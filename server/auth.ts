import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

// Extend Express.User type to match our schema
declare global {
  namespace Express {
    interface User {
      id: number;
      email: string;
      firstName: string;
      lastName: string;
      role: "salesperson" | "manager";
      active: boolean;
      lastLogin?: Date;
      salespersonId?: number;
      avatarUrl?: string;
    }
  }
}

// Promisify scrypt
const scryptAsync = promisify(scrypt);

/**
 * Hash a password using scrypt with a random salt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

/**
 * Compare a password with a stored hashed password
 */
export async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

/**
 * Set up authentication for the Express app
 */
export function setupAuth(app: Express) {
  // Configure session
  const isProduction = process.env.NODE_ENV === 'production';
  
  const sessionSettings: session.SessionOptions = {
    store: new PostgresSessionStore({
      pool,
      tableName: "sessions",
      createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET || 'brim-crm-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      httpOnly: true,
      // In production, allow cookies to be sent over all connections (not just HTTPS)
      // This is not ideal for security but helps with deployment issues
      sameSite: isProduction ? 'none' : 'lax',
      secure: false // Set to false to allow cookies over HTTP on deployed environment
    }
  };
  
  console.log("Session configured with settings:", {
    isProduction,
    cookieSettings: sessionSettings.cookie,
    store: sessionSettings.store ? "Using PostgresSessionStore" : "No session store"
  });

  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Setup authentication strategy
  passport.use(new LocalStrategy(
    {
      usernameField: 'email',
      passwordField: 'password'
    },
    async (email, password, done) => {
      try {
        // Find the user by email
        const user = await storage.getUserByEmail(email);
        
        // If user not found or inactive
        if (!user || !user.active) {
          return done(null, false, { message: 'Invalid email or password' });
        }
        
        // Check password
        const isValid = await comparePasswords(password, user.passwordHash);
        if (!isValid) {
          return done(null, false, { message: 'Invalid email or password' });
        }
        
        // Update last login time
        await storage.updateLastLogin(user.id);
        
        // Return user without password hash
        const { passwordHash, ...userWithoutPassword } = user;
        return done(null, userWithoutPassword as Express.User);
      } catch (err) {
        return done(err);
      }
    }
  ));

  // Serialize user to session
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        return done(null, false);
      }
      
      const { passwordHash, ...userWithoutPassword } = user;
      done(null, userWithoutPassword as Express.User);
    } catch (err) {
      done(err);
    }
  });

  // Authentication middleware
  const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // Manager role middleware
  const isManager = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated() && req.user.role === 'manager') {
      return next();
    }
    res.status(403).json({ message: "Forbidden: Manager role required" });
  };

  // Authentication Routes
  
  // Register a new user
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, firstName, lastName, password, token } = req.body;
      
      // Validate the invitation token
      const invitation = await storage.getInvitationByToken(token);
      
      if (!invitation) {
        return res.status(400).json({ message: "Invalid invitation token" });
      }
      
      if (invitation.status !== "pending") {
        return res.status(400).json({ 
          message: invitation.status === "accepted" 
            ? "Invitation has already been used" 
            : "Invitation has expired" 
        });
      }
      
      if (new Date() > invitation.expiresAt) {
        await storage.updateInvitationStatus(invitation.id, "expired");
        return res.status(400).json({ message: "Invitation has expired" });
      }
      
      // Check if email matches invitation
      if (invitation.email.toLowerCase() !== email.toLowerCase()) {
        return res.status(400).json({ message: "Email does not match invitation" });
      }
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      
      // Create the user
      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({
        email,
        firstName,
        lastName,
        passwordHash: hashedPassword,
        role: invitation.role,
        active: true,
        avatarUrl: null,
        // Associate with existing salesperson if applicable (this logic would depend on your business rules)
        salespersonId: null
      });
      
      // Mark invitation as accepted
      await storage.updateInvitationStatus(invitation.id, "accepted");
      
      // Log in the new user
      const { passwordHash, ...userWithoutPassword } = user;
      req.login(userWithoutPassword, (err) => {
        if (err) {
          return res.status(500).json({ message: "Error logging in after registration" });
        }
        return res.status(201).json({ user: userWithoutPassword });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Error during registration" });
    }
  });
  
  // Login
  app.post("/api/auth/login", (req, res, next) => {
    console.log("Login attempt for email:", req.body.email);
    
    passport.authenticate("local", (err, user, info) => {
      if (err) {
        console.error("Authentication error:", err);
        return next(err);
      }
      
      if (!user) {
        console.log("Authentication failed:", info?.message || "Invalid credentials");
        return res.status(401).json({ message: info?.message || "Invalid credentials" });
      }
      
      console.log("User authenticated successfully:", user.email);
      
      req.login(user, (err) => {
        if (err) {
          console.error("Session login error:", err);
          return next(err);
        }
        
        console.log("User logged in and session established:", req.isAuthenticated());
        console.log("Session info:", {
          id: req.sessionID,
          cookie: req.session.cookie
        });
        
        return res.json({ user });
      });
    })(req, res, next);
  });
  
  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error during logout" });
      }
      res.json({ success: true });
    });
  });
  
  // Get current user
  app.get("/api/auth/user", (req, res) => {
    console.log("GET /api/auth/user - isAuthenticated:", req.isAuthenticated());
    console.log("Session ID:", req.sessionID);
    console.log("Session object:", req.session);
    
    if (req.isAuthenticated()) {
      console.log("User is authenticated, returning user data:", req.user);
      res.json({ authenticated: true, user: req.user });
    } else {
      console.log("User is not authenticated");
      res.status(401).json({ authenticated: false });
    }
  });
  
  // Change password
  app.post("/api/auth/change-password", isAuthenticated, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      // Get full user with password hash
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const isValid = await comparePasswords(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Update password
      const hashedPassword = await hashPassword(newPassword);
      await storage.updateUser(user.id, { passwordHash: hashedPassword });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Password change error:", error);
      res.status(500).json({ message: "Error changing password" });
    }
  });
  
  // User Management Routes (Manager only)
  
  // List all users
  app.get("/api/users", isManager, async (req, res) => {
    try {
      const users = await storage.getUsers();
      // Remove password hashes before sending
      const sanitizedUsers = users.map(({ passwordHash, ...user }) => user);
      res.json(sanitizedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  });
  
  // Create invitation
  app.post("/api/invitations", isManager, async (req, res) => {
    try {
      const { email, role } = req.body;
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Check if there's already a pending invitation
      const existingInvitation = await storage.getInvitationByEmail(email);
      if (existingInvitation && existingInvitation.status === "pending") {
        return res.status(400).json({ message: "Invitation already sent to this email" });
      }
      
      // Generate token and expiration date (48 hours from now)
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 48);
      
      // Create invitation
      const invitation = await storage.createInvitation({
        email,
        role: role || "salesperson",
        invitedBy: req.user.id,
        token,
        expiresAt
      });
      
      // Send invitation email
      try {
        const inviter = await storage.getUser(req.user?.id as number);
        const inviterName = inviter ? `${inviter.firstName} ${inviter.lastName}` : "A manager";
        
        // Import and use the email service
        const { sendInvitationEmail } = await import('./email');
        
        // Generate the invitation URL
        const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
        const inviteUrl = `${baseUrl}/auth?token=${invitation.token}`;
        
        await sendInvitationEmail({
          to: email,
          inviterName,
          inviteUrl,
          role: invitation.role
        });
      } catch (emailError) {
        console.error("Error sending invitation email:", emailError);
        // Continue even if email fails - the invitation is still created
      }
      
      res.status(201).json({ 
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt
      });
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(500).json({ message: "Error creating invitation" });
    }
  });
  
  // List invitations (manager only)
  app.get("/api/invitations", isManager, async (req, res) => {
    try {
      const invitations = await storage.getInvitations();
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching invitations:", error);
      res.status(500).json({ message: "Error fetching invitations" });
    }
  });

  return { isAuthenticated, isManager };
}