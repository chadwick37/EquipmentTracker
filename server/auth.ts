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

// PostgreSQL session store
const PostgresSessionStore = connectPg(session);

// Set up the Express session store
const sessionStore = new PostgresSessionStore({
  pool,
  tableName: 'user_sessions', // This is the default table name
  createTableIfMissing: true
});

// Declare our extended Express User interface
declare global {
  namespace Express {
    interface User {
      id: number;
      email: string;
      firstName: string;
      lastName: string;
      role: "salesperson" | "manager";
      active: boolean;
      salespersonId?: number;
      avatarUrl?: string;
      lastLogin?: Date;
    }
  }
}

// Convert scrypt callback to a Promise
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
  // Set up session configuration
  const sessionSettings: session.SessionOptions = {
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'brim-crm-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
    },
  };

  // Set up sessions and passport
  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Set up the local strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email", // Use email instead of username
        passwordField: "password",
      },
      async (email, password, done) => {
        try {
          // Find the user
          const user = await storage.getUserByEmail(email);
          
          // If user doesn't exist or password doesn't match
          if (!user || !(await comparePasswords(password, user.passwordHash))) {
            return done(null, false, { message: "Invalid email or password" });
          }
          
          // If user is inactive
          if (!user.active) {
            return done(null, false, { message: "Account is inactive" });
          }

          // Update last login time
          await storage.updateLastLogin(user.id);
          
          // Success - return the user
          return done(null, user);
        } catch (err) {
          done(err);
        }
      }
    )
  );

  // Serialization functions for sessions
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        return done(null, false);
      }
      
      // Only allow active users
      if (!user.active) {
        return done(null, false);
      }
      
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // Auth helper middleware
  // Check if a user is authenticated
  const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // Check if a user is a manager
  const isManager = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated() && req.user.role === "manager") {
      return next();
    }
    res.status(403).json({ message: "Forbidden" });
  };

  // ===== Auth Routes =====
  
  // Register a new user (only with valid invite token)
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName, token } = req.body;
      
      // Check if we have this invitation
      const invitation = await storage.getInvitationByToken(token);
      
      // Validate the invitation
      if (!invitation) {
        return res.status(400).json({ message: "Invalid invitation token" });
      }
      
      // Check if the invitation is pending
      if (invitation.status !== "pending") {
        return res.status(400).json({ message: "Invitation has already been used or expired" });
      }
      
      // Check if the email matches the invited email
      if (invitation.email.toLowerCase() !== email.toLowerCase()) {
        return res.status(400).json({ message: "Email does not match the invited email" });
      }
      
      // Check if the token is expired
      if (new Date() > invitation.expiresAt) {
        await storage.updateInvitationStatus(invitation.id, "expired");
        return res.status(400).json({ message: "Invitation has expired" });
      }
      
      // Check if the user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Hash the password
      const passwordHash = await hashPassword(password);
      
      // Create the user
      const user = await storage.createUser({
        email,
        passwordHash,
        firstName,
        lastName,
        role: invitation.role,
        active: true,
      });
      
      // Mark the invitation as accepted
      await storage.updateInvitationStatus(invitation.id, "accepted");
      
      // Log the user in
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Error logging in" });
        }
        res.status(201).json({ user });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Error creating user" });
    }
  });

  // Login
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err, user, info) => {
      if (err) {
        return next(err);
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid email or password" });
      }
      req.login(user, (err) => {
        if (err) {
          return next(err);
        }
        return res.json({ user });
      });
    })(req, res, next);
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error logging out" });
      }
      res.json({ success: true });
    });
  });

  // Get current user
  app.get("/api/auth/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }
    res.json({ authenticated: true, user: req.user });
  });

  // User Invitation Routes (manager only)
  
  // Create an invitation
  app.post("/api/invitations", isManager, async (req, res) => {
    try {
      const { email, role } = req.body;
      
      // Check if the user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Check if there's already a pending invitation
      const existingInvitation = await storage.getInvitationByEmail(email);
      if (existingInvitation && existingInvitation.status === "pending") {
        return res.status(400).json({ message: "There is already a pending invitation for this email" });
      }
      
      // Generate a token and set expiration
      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now
      
      // Create the invitation
      const invitation = await storage.createInvitation({
        email,
        role,
        token,
        expiresAt,
        invitedBy: req.user.id,
        status: "pending",
      });
      
      // Send the invitation email (placeholder - will implement with SendGrid)
      // await sendInvitationEmail(invitation);
      
      res.status(201).json({ invitation });
    } catch (error) {
      console.error("Invitation error:", error);
      res.status(500).json({ message: "Error creating invitation" });
    }
  });

  // Get all invitations (manager only)
  app.get("/api/invitations", isManager, async (req, res) => {
    try {
      const invitations = await storage.getInvitations();
      res.json(invitations);
    } catch (error) {
      console.error("Get invitations error:", error);
      res.status(500).json({ message: "Error fetching invitations" });
    }
  });

  // Delete an invitation (manager only)
  app.delete("/api/invitations/:id", isManager, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteInvitation(id);
      
      if (!success) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Delete invitation error:", error);
      res.status(500).json({ message: "Error deleting invitation" });
    }
  });

  // User Management Routes (manager only)
  
  // Get all users (manager only)
  app.get("/api/users", isManager, async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  });

  // Update a user (manager only, except self-updates)
  app.put("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Only managers can update other users
      if (id !== req.user.id && req.user.role !== "manager") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Don't allow role changes except by managers
      if (req.body.role && req.user.role !== "manager") {
        return res.status(403).json({ message: "Cannot change role" });
      }

      // Update the user
      const user = await storage.updateUser(id, req.body);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Error updating user" });
    }
  });

  // Deactivate a user (manager only)
  app.post("/api/users/:id/deactivate", isManager, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Don't allow deactivating yourself
      if (id === req.user.id) {
        return res.status(400).json({ message: "Cannot deactivate yourself" });
      }
      
      const user = await storage.updateUser(id, { active: false });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Deactivate user error:", error);
      res.status(500).json({ message: "Error deactivating user" });
    }
  });

  // Reactivate a user (manager only)
  app.post("/api/users/:id/reactivate", isManager, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.updateUser(id, { active: true });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Reactivate user error:", error);
      res.status(500).json({ message: "Error reactivating user" });
    }
  });

  // Reset a user's password (manager only)
  app.post("/api/users/:id/reset-password", isManager, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { newPassword } = req.body;
      
      if (!newPassword) {
        return res.status(400).json({ message: "New password is required" });
      }
      
      const passwordHash = await hashPassword(newPassword);
      const user = await storage.updateUser(id, { passwordHash });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Error resetting password" });
    }
  });

  // Change own password
  app.post("/api/auth/change-password", isAuthenticated, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current and new passwords are required" });
      }
      
      // Get the user with their current password hash
      const user = await storage.getUser(req.user.id);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify the current password
      const isPasswordValid = await comparePasswords(currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Update with the new password
      const passwordHash = await hashPassword(newPassword);
      await storage.updateUser(user.id, { passwordHash });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Error changing password" });
    }
  });
  
  // Return the middleware functions for use in other routes
  return { isAuthenticated, isManager };
}