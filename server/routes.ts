import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import crypto from "crypto";
import { storage } from "./storage";
import { 
  insertPersonSchema, 
  insertDealSchema, 
  insertTaskSchema, 
  insertLeadSourceSchema,
  insertDealPersonSchema,
  insertActivitySchema,
  insertUserSchema,
  insertUserNotificationPreferencesSchema,
  insertUserTableStateSchema,
  Deal
} from "@shared/schema";
import { z } from "zod";
import { setupAuth, comparePasswords, hashPassword } from "./auth";
import { sendInvitationEmail } from "./email";
import { gmailRouter } from "./routes/gmail";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication
  const { isAuthenticated, isManager } = setupAuth(app);
  
  // Invitation validation route (public)
  app.get("/api/invitations/validate/:token", async (req, res) => {
    try {
      const token = req.params.token;
      const invitation = await storage.getInvitationByToken(token);
      
      if (!invitation) {
        return res.status(404).json({ valid: false, message: "Invitation not found" });
      }
      
      if (invitation.status !== "pending") {
        return res.status(400).json({ 
          valid: false, 
          message: invitation.status === "accepted" 
            ? "Invitation has already been used" 
            : "Invitation has expired" 
        });
      }
      
      if (new Date() > invitation.expiresAt) {
        await storage.updateInvitationStatus(invitation.id, "expired");
        return res.status(400).json({ valid: false, message: "Invitation has expired" });
      }
      
      res.json({ 
        valid: true, 
        email: invitation.email,
        role: invitation.role
      });
    } catch (error) {
      console.error("Invitation validation error:", error);
      res.status(500).json({ valid: false, message: "Error validating invitation" });
    }
  });
  
  // User Management and Invitation routes
  app.get("/api/users", isManager, async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  
  // List of salesperson users accessible by all authenticated users
  app.get("/api/users/salespeople", async (req, res) => {
    try {
      // First check if the user is authenticated
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const users = await storage.getUsers();
      // Filter to only include active users with salesperson role or both roles if needed
      const salespeople = users.filter(user => user.active && (user.role === "salesperson" || user.role === "manager"));
      res.json(salespeople);
    } catch (error) {
      console.error("Error fetching salespeople:", error);
      res.status(500).json({ message: "Failed to fetch salespeople" });
    }
  });
  
  // List of all users for notification purposes - accessible by all authenticated users
  app.get("/api/users/for-notifications", async (req, res) => {
    try {
      // First check if the user is authenticated
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const users = await storage.getUsers();
      // Only include active users and return minimal info needed for notification UI
      const notifiableUsers = users
        .filter(user => user.active)
        .map(user => ({
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email
        }));
      
      res.json(notifiableUsers);
    } catch (error) {
      console.error("Error fetching users for notifications:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  
  // New simplified assignment dropdown endpoint - all in users table now
  app.get("/api/user-assignments", async (req, res) => {
    try {
      // First check if the user is authenticated  
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Get active users that can be assigned
      const users = await storage.getUsers();
      
      // Create assignment options directly from users
      const assignmentOptions = users
        .filter(user => user.active)
        .map(user => {
          return {
            id: user.id,  // The user ID is now directly used for assignment
            name: `${user.firstName} ${user.lastName}`,
            email: user.email,
            role: user.role,
            phone: user.phone
          };
        });
      
      res.json(assignmentOptions);
    } catch (error) {
      console.error("Error creating assignment options:", error);
      res.status(500).json({ message: "Failed to create assignment options" });
    }
  });
  
  // Get a specific user (either the current user or managers can view any user)
  app.get("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Check if the user is authorized to view this profile
      // Only allow if it's the user's own profile or if the requester is a manager
      if (req.user.id !== userId && req.user.role !== "manager") {
        return res.status(403).json({ message: "You don't have permission to view this user's profile" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
  // Update a user's profile
  app.patch("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      // Check if the user is authorized to update this profile
      // Only allow if it's the user's own profile or if the requester is a manager
      if (!req.user || (req.user.id !== userId && req.user.role !== "manager")) {
        return res.status(403).json({ message: "You don't have permission to update this user's profile" });
      }
      
      // Build the update data object based on user role
      let updateData = {}; 
      
      if (req.user.role === "manager") {
        // Managers can update all fields
        updateData = {
          firstName: req.body.firstName,
          lastName: req.body.lastName,
          email: req.body.email,
          phone: req.body.phone,
          website: req.body.website,
          storeAddress: req.body.storeAddress,
          jobTitle: req.body.jobTitle,
          avatarUrl: req.body.avatarUrl,
          active: req.body.active,
          role: req.body.role
        };
      } else {
        // Salespeople can update more fields except sensitive ones like email/role
        updateData = {
          firstName: req.body.firstName,
          lastName: req.body.lastName,
          phone: req.body.phone,
          website: req.body.website,
          storeAddress: req.body.storeAddress,
          jobTitle: req.body.jobTitle,
          avatarUrl: req.body.avatarUrl
        };
      }
      
      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });
      
      const updatedUser = await storage.updateUser(userId, updateData);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ 
        message: error instanceof Error 
          ? error.message 
          : "Failed to update user" 
      });
    }
  });
  
  // Update a user's role (managers only)
  app.patch("/api/users/:id/role", isManager, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { role } = req.body;
      
      if (!role || !["manager", "salesperson"].includes(role)) {
        return res.status(400).json({ message: "Invalid role specified" });
      }
      
      // Check if trying to change own role
      if (req.user.id === userId) {
        return res.status(403).json({ message: "You cannot change your own role" });
      }
      
      const updatedUser = await storage.updateUser(userId, { role });
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });
  
  // Delete a user (managers only)
  app.delete("/api/users/:id", isManager, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Check if trying to delete self
      if (req.user.id === userId) {
        return res.status(403).json({ message: "You cannot delete your own account" });
      }
      
      const deleted = await storage.deleteUser(userId);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });
  
  // Change password (users can only change their own password)
  app.patch("/api/users/:id/password", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { currentPassword, newPassword } = req.body;
      
      // Users can only change their own password
      if (req.user.id !== userId) {
        return res.status(403).json({ message: "You don't have permission to change this user's password" });
      }
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      
      // Get the user to verify current password
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Using the comparePasswords and hashPassword functions from auth.ts imports
      
      // Verify current password
      const isPasswordValid = await comparePasswords(currentPassword, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);
      
      // Update the user's password
      const updatedUser = await storage.updateUser(userId, { passwordHash: hashedPassword });
      if (!updatedUser) {
        return res.status(404).json({ message: "Failed to update password" });
      }
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Get user notification preferences
  app.get("/api/users/:id/notification-preferences", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Check if user is authorized to view these preferences
      if (req.user!.id !== userId && req.user!.role !== "manager") {
        return res.status(403).json({ message: "You don't have permission to view these preferences" });
      }
      
      let preferences = await storage.getUserNotificationPreferences(userId);
      
      // If no preferences exist, create default ones
      if (!preferences) {
        preferences = await storage.createUserNotificationPreferences({
          userId,
          emailNotifications: true,
          leadAssignments: true,
          dealUpdates: true,
          taskReminders: true,
        });
      }
      
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching notification preferences:", error);
      res.status(500).json({ message: "Failed to fetch notification preferences" });
    }
  });

  // Update user notification preferences
  app.put("/api/users/:id/notification-preferences", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Check if user is authorized to update these preferences
      if (req.user!.id !== userId && req.user!.role !== "manager") {
        return res.status(403).json({ message: "You don't have permission to update these preferences" });
      }
      
      const data = insertUserNotificationPreferencesSchema.partial().parse(req.body);
      let preferences = await storage.updateUserNotificationPreferences(userId, data);
      
      // If no preferences exist, create them
      if (!preferences) {
        preferences = await storage.createUserNotificationPreferences({
          userId,
          emailNotifications: data.emailNotifications ?? true,
          leadAssignments: data.leadAssignments ?? true,
          dealUpdates: data.dealUpdates ?? true,
          taskReminders: data.taskReminders ?? true,
        });
      }
      
      res.json(preferences);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid preference data", errors: error.errors });
      }
      console.error("Error updating notification preferences:", error);
      res.status(500).json({ message: "Failed to update notification preferences" });
    }
  });

  app.get("/api/invitations", isManager, async (req, res) => {
    try {
      const invitations = await storage.getInvitations();
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching invitations:", error);
      res.status(500).json({ message: "Failed to fetch invitations" });
    }
  });
  
  // Delete invitation (manager only)
  app.delete("/api/invitations/:id", isManager, async (req, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const success = await storage.deleteInvitation(invitationId);
      
      if (!success) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ message: "Failed to delete invitation" });
    }
  });
  
  // Resend invitation email (manager only)
  app.post("/api/invitations/:id/resend", isManager, async (req, res) => {
    try {
      const invitationId = parseInt(req.params.id);
      const invitation = await storage.getInvitation(invitationId);
      
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }
      
      // Check if invitation is expired or already accepted
      if (invitation.status !== "pending") {
        return res.status(400).json({ 
          message: invitation.status === "accepted" 
            ? "Invitation has already been accepted" 
            : "Invitation has expired" 
        });
      }
      
      // Generate the invitation URL
      // Use REPLIT_DOMAINS for production, or fallback to the request host
      const host = process.env.REPLIT_DOMAINS 
        ? process.env.REPLIT_DOMAINS.split(',')[0] 
        : req.get('host');
      const inviteUrl = `${req.protocol}://${host}/auth?token=${invitation.token}`;
      
      // Get the inviter's name
      const inviterName = req.user && req.user.firstName && req.user.lastName 
        ? `${req.user.firstName} ${req.user.lastName}` 
        : "A manager";
      
      // Send the invitation email
      const emailSent = await sendInvitationEmail({
        to: invitation.email,
        inviterName,
        inviteUrl,
        role: invitation.role
      });
      
      if (!emailSent && process.env.NODE_ENV === "development") {
        console.log("Email would have been sent in production with the following details:");
        console.log(`- To: ${invitation.email}`);
        console.log(`- Invite URL: ${inviteUrl}`);
        
        // Still return success in development for testing purposes
        return res.status(200).json({ 
          message: "Development mode: Email would have been sent in production",
          inviteUrl
        });
      }
      
      res.status(200).json({ message: "Invitation email has been resent" });
    } catch (error) {
      console.error("Error resending invitation:", error);
      res.status(500).json({ message: "Failed to resend invitation" });
    }
  });

  app.post("/api/invitations", isManager, async (req, res) => {
    try {
      const { email, role } = req.body;
      
      // Check if email is already registered
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email is already registered as a user" });
      }
      
      // Check if there's already a pending invitation
      const existingInvitation = await storage.getInvitationByEmail(email);
      if (existingInvitation && existingInvitation.status === "pending") {
        return res.status(400).json({ message: "An invitation has already been sent to this email" });
      }
      
      // Generate a random token
      const token = crypto.randomBytes(32).toString('hex');
      
      // Set expiration to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      // Create the invitation
      const invitation = await storage.createInvitation({
        email,
        role,
        invitedBy: req.user?.id || 0,
        token,
        expiresAt
      });
      
      // Get the inviter's name
      const inviterName = req.user && req.user.firstName && req.user.lastName 
        ? `${req.user.firstName} ${req.user.lastName}` 
        : "A manager";
      
      // Generate the invitation URL
      // Use REPLIT_DOMAINS for production, or fallback to the request host
      const host = process.env.REPLIT_DOMAINS 
        ? process.env.REPLIT_DOMAINS.split(',')[0] 
        : req.get('host');
      const inviteUrl = `${req.protocol}://${host}/auth?token=${token}`;
      
      // Send invitation email
      const emailSent = await sendInvitationEmail({
        to: email,
        inviterName,
        inviteUrl,
        role
      });
      
      if (!emailSent && process.env.NODE_ENV === "development") {
        console.log("Email would have been sent in production with the following details:");
        console.log(`- To: ${email}`);
        console.log(`- Invite URL: ${inviteUrl}`);
      }
      
      res.status(201).json(invitation);
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(500).json({ message: "Failed to create invitation" });
    }
  });

  // We will move the protection middleware below
  // Authentication-related routes are already defined in setupAuth
  // Salesperson routes - now mapped to users with salesperson role
  app.get("/api/salespersons", async (req, res) => {
    try {
      const users = await storage.getUsers();
      // Format user data to match old salesperson format for backwards compatibility
      const salespersons = users
        .filter(user => user.active && (user.role === "salesperson" || user.role === "manager"))
        .map(user => ({
          id: user.id,
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          role: user.role === "manager" ? "Sales Manager" : "Sales Representative",
          phone: user.phone || null,
          avatarUrl: user.avatarUrl
        }));
      
      res.json(salespersons);
    } catch (error) {
      console.error("Error fetching salespersons:", error);
      res.status(500).json({ message: "Failed to fetch salespersons" });
    }
  });
  
  app.get("/api/salespersons/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      
      if (!user) {
        return res.status(404).json({ message: "Salesperson not found" });
      }
      
      // Format as a salesperson for backwards compatibility
      const salesperson = {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role === "manager" ? "Sales Manager" : "Sales Representative",
        phone: user.phone || null,
        avatarUrl: user.avatarUrl
      };
      
      res.json(salesperson);
    } catch (error) {
      console.error("Error fetching salesperson:", error);
      res.status(500).json({ message: "Failed to fetch salesperson" });
    }
  });
  
  // For creating salespeople, use the invitation system instead
  app.post("/api/salespersons", isManager, async (req, res) => {
    return res.status(400).json({ 
      message: "Creating salespeople is now handled through the user invitation system at /api/invitations"
    });
  });
  
  // For updating salespeople, use the user update endpoint instead
  app.put("/api/salespersons/:id", isManager, async (req, res) => {
    return res.status(400).json({ 
      message: "Updating salespeople is now handled through the user management system at /api/users/:id"
    });
  });
  
  // Deleting salespersons is now mapped to user management
  app.delete("/api/salespersons/:id", isManager, async (req, res) => {
    return res.status(400).json({ 
      message: "Deleting salespeople is now handled through the user management system at /api/users/:id"
    });
  });
  
  // People routes (formerly Lead routes)
  app.get("/api/people", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    
    let people;
    if (assignedTo) {
      people = await storage.getPeopleByAssignee(assignedTo);
    } else {
      people = await storage.getPeople();
    }
    
    res.json(people);
  });
  
  app.get("/api/people/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const person = await storage.getPerson(id);
    
    if (!person) {
      return res.status(404).json({ message: "Person not found" });
    }
    
    res.json(person);
  });
  
  app.get("/api/people/:id/deals", async (req, res) => {
    const id = parseInt(req.params.id);
    const deals = await storage.getPersonDeals(id);
    
    res.json(deals);
  });
  
  app.post("/api/people", async (req, res) => {
    try {
      const data = insertPersonSchema.parse(req.body);
      const person = await storage.createPerson(data);
      res.status(201).json(person);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid person data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create person" });
    }
  });
  
  // PATCH endpoint for people (for table cell edits)
  app.patch("/api/people/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertPersonSchema.partial().parse(req.body);
      
      const person = await storage.updatePerson(id, data);
      
      if (!person) {
        return res.status(404).json({ message: "Person not found" });
      }
      
      res.json(person);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid person data", errors: error.errors });
      }
      console.error("Error updating person:", error);
      res.status(500).json({ message: "Failed to update person" });
    }
  });

  app.put("/api/people/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertPersonSchema.partial().parse(req.body);
      
      // Get the existing person to check for assignment changes
      const existingPerson = await storage.getPerson(id);
      if (!existingPerson) {
        return res.status(404).json({ message: "Person not found" });
      }
      
      const person = await storage.updatePerson(id, data);
      
      if (!person) {
        return res.status(404).json({ message: "Person not found" });
      }
      
      // Check if assignedTo changed and send notification if needed
      if (data.assignedTo && data.assignedTo !== existingPerson.assignedTo) {
        // Import notification service at the top of the file
        const { sendLeadAssignmentNotification, getBaseUrl } = await import('./notifications');
        
        try {
          // Get the assigned user
          const assignedUser = await storage.getUser(data.assignedTo);
          // Get the current user (who made the assignment)
          const assignedBy = req.user;
          // Get company settings for company name
          const companySettings = await storage.getCompanySettings();
          
          if (assignedUser && assignedBy) {
            await sendLeadAssignmentNotification({
              assignedUser,
              person,
              assignedBy,
              companyName: companySettings?.name || 'BRIM Equipment',
              baseUrl: getBaseUrl(req),
            });
          }
        } catch (notificationError) {
          console.error('Error sending lead assignment notification:', notificationError);
          // Don't fail the update if notification fails
        }
      }
      
      res.json(person);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid person data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update person" });
    }
  });
  
  app.delete("/api/people/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deletePerson(id);
    
    if (!success) {
      return res.status(404).json({ message: "Person not found" });
    }
    
    res.status(204).end();
  });

  // Lead Sources routes
  app.get("/api/lead-sources", async (req, res) => {
    const leadSources = await storage.getLeadSources();
    res.json(leadSources);
  });
  
  app.get("/api/lead-sources/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const leadSource = await storage.getLeadSource(id);
    
    if (!leadSource) {
      return res.status(404).json({ message: "Lead source not found" });
    }
    
    res.json(leadSource);
  });
  
  app.post("/api/lead-sources", async (req, res) => {
    try {
      const data = insertLeadSourceSchema.parse(req.body);
      const leadSource = await storage.createLeadSource(data);
      res.status(201).json(leadSource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid lead source data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create lead source" });
    }
  });
  
  app.put("/api/lead-sources/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertLeadSourceSchema.partial().parse(req.body);
      const leadSource = await storage.updateLeadSource(id, data);
      
      if (!leadSource) {
        return res.status(404).json({ message: "Lead source not found" });
      }
      
      res.json(leadSource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid lead source data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update lead source" });
    }
  });
  
  app.delete("/api/lead-sources/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteLeadSource(id);
    
    if (!success) {
      return res.status(404).json({ message: "Lead source not found" });
    }
    
    res.status(204).end();
  });
  
  // Deal routes
  app.get("/api/deals", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    const stage = req.query.stage as string | undefined;
    
    let deals;
    if (assignedTo) {
      deals = await storage.getDealsByAssignee(assignedTo);
    } else if (stage) {
      deals = await storage.getDealsByStage(stage);
    } else {
      deals = await storage.getDeals();
    }
    
    res.json(deals);
  });
  
  app.get("/api/deals/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const deal = await storage.getDeal(id);
    
    if (!deal) {
      return res.status(404).json({ message: "Deal not found" });
    }
    
    res.json(deal);
  });
  
  app.get("/api/deals/:id/people", async (req, res) => {
    const id = parseInt(req.params.id);
    const dealPeople = await storage.getDealPeople(id);
    
    res.json(dealPeople);
  });
  
  app.get("/api/deals/:id/people-with-details", async (req, res) => {
    const id = parseInt(req.params.id);
    const dealPeopleWithDetails = await storage.getDealPeopleWithDetails(id);
    
    res.json(dealPeopleWithDetails);
  });
  
  app.post("/api/deals/:id/people/:personId/set-primary", async (req, res) => {
    const dealId = parseInt(req.params.id);
    const personId = parseInt(req.params.personId);
    
    const success = await storage.setPersonAsPrimary(dealId, personId);
    
    if (!success) {
      return res.status(404).json({ message: "Deal-person relationship not found" });
    }
    
    res.status(200).json({ success: true });
  });
  
  app.post("/api/deals", async (req, res) => {
    try {
      console.log("Creating new deal with data:", req.body);
      
      // Extract and parse the 'people' array from request body before validation
      let people = null;
      
      // Check if people exists and parse it if it's a string
      if (req.body.people) {
        try {
          if (typeof req.body.people === 'string') {
            // First try to parse as JSON
            try {
              people = JSON.parse(req.body.people);
              console.log("Successfully parsed people from JSON string:", people);
            } catch (e) {
              // If JSON parsing fails, try comma-separated format
              people = req.body.people.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
              console.log("Parsed people from comma-separated string:", people);
            }
          } else if (Array.isArray(req.body.people)) {
            // It's already an array
            people = req.body.people;
            console.log("People is already an array:", people);
          }
        } catch (err) {
          console.error("Error parsing people:", err);
        }
      }
      
      console.log("Final people value for processing new deal:", people);
      
      // Create a data object without the people array for validation
      const dealData = {...req.body};
      delete dealData.people;
      
      // Validate deal data
      const data = insertDealSchema.parse(dealData);

      // Create the deal first
      const deal = await storage.createDeal(data);
      console.log("Created deal with ID:", deal.id);
      
      // If people were provided, add them to the deal
      if (people && Array.isArray(people) && people.length > 0) {
        console.log("Adding people to deal:", people);
        
        // Add the first person as primary
        const personId = people[0];
        await storage.addPersonToDeal({
          dealId: deal.id,
          personId,
          isPrimary: true
        });
        console.log("Added primary person:", personId);
        
        // Add any additional people
        for (let i = 1; i < people.length; i++) {
          await storage.addPersonToDeal({
            dealId: deal.id,
            personId: people[i],
            isPrimary: false
          });
          console.log("Added additional person:", people[i]);
        }
      } else {
        console.log("No people provided with this deal");
      }
      
      res.status(201).json(deal);
    } catch (error) {
      console.error("Error creating deal:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create deal" });
    }
  });
  
  // PATCH endpoint for deals (for table cell edits)
  app.patch("/api/deals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertDealSchema.partial().parse(req.body);
      
      const deal = await storage.updateDeal(id, data);
      
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }
      
      res.json(deal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal data", errors: error.errors });
      }
      console.error("Error updating deal:", error);
      res.status(500).json({ message: "Failed to update deal" });
    }
  });
  
  app.put("/api/deals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log("Updating deal:", id, "with data:", req.body);
      
      // Extract and parse the 'people' array from request body before validation
      let people = null;
      
      // Check if people exists and parse it if it's a string
      if (req.body.people) {
        try {
          if (typeof req.body.people === 'string') {
            // First try to parse as JSON
            try {
              people = JSON.parse(req.body.people);
              console.log("Successfully parsed people from JSON string:", people);
            } catch (e) {
              // If JSON parsing fails, try comma-separated format
              people = req.body.people.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
              console.log("Parsed people from comma-separated string:", people);
            }
          } else if (Array.isArray(req.body.people)) {
            // It's already an array
            people = req.body.people;
            console.log("People is already an array:", people);
          }
        } catch (err) {
          console.error("Error parsing people:", err);
        }
      }
      
      console.log("Final people value for processing:", people);
      
      // Create a data object without the people array for validation
      const dealData = {...req.body};
      delete dealData.people;
      
      // Get the existing deal to check for assignment changes
      const existingDeal = await storage.getDeal(id);
      if (!existingDeal) {
        return res.status(404).json({ message: "Deal not found" });
      }
      
      // Validate deal data
      const data = insertDealSchema.partial().parse(dealData);
      
      // Update the deal first
      const deal = await storage.updateDeal(id, data);
      
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }
      
      // Check if assignedTo changed and send notification if needed
      if (data.assignedTo && data.assignedTo !== existingDeal.assignedTo) {
        // Import notification service
        const { sendLeadAssignmentNotification, getBaseUrl } = await import('./notifications');
        
        try {
          // Get the assigned user
          const assignedUser = await storage.getUser(data.assignedTo);
          // Get the current user (who made the assignment)
          const assignedBy = req.user;
          // Get company settings for company name
          const companySettings = await storage.getCompanySettings();
          
          // Get the primary person associated with this deal for the notification
          const dealPeople = await storage.getDealPeopleWithDetails(id);
          const primaryPerson = dealPeople.find(dp => dp.isPrimary)?.person || dealPeople[0]?.person;
          
          if (assignedUser && assignedBy && primaryPerson) {
            await sendLeadAssignmentNotification({
              assignedUser,
              person: primaryPerson,
              deal,
              assignedBy,
              companyName: companySettings?.name || 'BRIM Equipment',
              baseUrl: getBaseUrl(req),
            });
          }
        } catch (notificationError) {
          console.error('Error sending deal assignment notification:', notificationError);
          // Don't fail the update if notification fails
        }
      }
      
      // If people were provided, update the deal-person relationships
      if (people && Array.isArray(people)) {
        console.log("Updating people for deal:", id, "with people:", people);
        
        // Get existing people associated with this deal
        const existingPeople = await storage.getDealPeople(id);
        const existingPeopleIds = existingPeople.map(dp => dp.personId);
        
        console.log("Existing people IDs:", existingPeopleIds);
        
        // Remove people no longer associated
        for (const existingPersonId of existingPeopleIds) {
          if (!people.includes(existingPersonId)) {
            console.log("Removing person", existingPersonId, "from deal", id);
            await storage.removePersonFromDeal(id, existingPersonId);
          }
        }
        
        // Add newly associated people
        for (const personId of people) {
          if (!existingPeopleIds.includes(personId)) {
            // Determine if this should be the primary contact
            // If no existing people remain associated or this is the first one being added
            const remainingPeopleCount = existingPeople
              .filter(p => people.includes(p.personId)).length;
            
            const isPrimary = remainingPeopleCount === 0;
            
            console.log("Adding person", personId, "to deal", id, "isPrimary:", isPrimary);
            await storage.addPersonToDeal({
              dealId: id,
              personId,
              isPrimary
            });
          }
        }
        
        // If we removed the primary contact, set a new one
        const currentPeople = await storage.getDealPeople(id);
        const hasPrimary = currentPeople.some(p => p.isPrimary);
        
        if (currentPeople.length > 0 && !hasPrimary) {
          console.log("Setting first person as primary since no primary exists");
          await storage.setPersonAsPrimary(id, currentPeople[0].personId);
        }
      }
      
      // Return the updated deal
      res.json(deal);
    } catch (error) {
      console.error("Error updating deal:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update deal" });
    }
  });
  
  app.delete("/api/deals/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteDeal(id);
    
    if (!success) {
      return res.status(404).json({ message: "Deal not found" });
    }
    
    res.status(204).end();
  });
  
  // Deal-Person routes
  app.post("/api/deals/:dealId/people", async (req, res) => {
    try {
      const dealId = parseInt(req.params.dealId);
      const data = insertDealPersonSchema.parse({
        ...req.body,
        dealId
      });
      
      const dealPerson = await storage.addPersonToDeal(data);
      res.status(201).json(dealPerson);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal-person data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add person to deal" });
    }
  });
  
  app.delete("/api/deals/:dealId/people/:personId", async (req, res) => {
    const dealId = parseInt(req.params.dealId);
    const personId = parseInt(req.params.personId);
    
    const success = await storage.removePersonFromDeal(dealId, personId);
    
    if (!success) {
      return res.status(404).json({ message: "Deal-person relationship not found" });
    }
    
    res.status(204).end();
  });
  
  app.put("/api/deals/:dealId/people/:personId/primary", async (req, res) => {
    const dealId = parseInt(req.params.dealId);
    const personId = parseInt(req.params.personId);
    
    const success = await storage.setPersonAsPrimary(dealId, personId);
    
    if (!success) {
      return res.status(404).json({ message: "Deal-person relationship not found" });
    }
    
    res.status(200).json({ success: true });
  });
  
  // Task routes
  app.get("/api/tasks", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    const dealId = req.query.dealId ? parseInt(req.query.dealId as string) : undefined;
    const personId = req.query.personId ? parseInt(req.query.personId as string) : undefined;
    const upcoming = req.query.upcoming ? parseInt(req.query.upcoming as string) : undefined;
    
    let tasks;
    if (assignedTo) {
      tasks = await storage.getTasksByAssignee(assignedTo);
    } else if (dealId) {
      tasks = await storage.getTasksByDeal(dealId);
    } else if (personId) {
      tasks = await storage.getTasksByPerson(personId);
    } else if (upcoming) {
      tasks = await storage.getUpcomingTasks(upcoming);
    } else {
      tasks = await storage.getTasks();
    }
    
    res.json(tasks);
  });
  
  app.get("/api/tasks/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const task = await storage.getTask(id);
    
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    res.json(task);
  });
  
  app.post("/api/tasks", async (req, res) => {
    try {
      const data = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(data);
      res.status(201).json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid task data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create task" });
    }
  });
  
  app.put("/api/tasks/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertTaskSchema.partial().parse(req.body);
      const task = await storage.updateTask(id, data);
      
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }
      
      res.json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid task data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update task" });
    }
  });
  
  app.delete("/api/tasks/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteTask(id);
    
    if (!success) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    res.status(204).end();
  });
  
  // Activity routes
  app.get("/api/activities", async (req, res) => {
    const activities = await storage.getActivities();
    res.json(activities);
  });
  
  app.get("/api/activities/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const activity = await storage.getActivityWithDetails(id);
    
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }
    
    res.json(activity);
  });
  
  app.get("/api/deals/:id/activities", async (req, res) => {
    const dealId = parseInt(req.params.id);
    const activities = await storage.getActivitiesByDealWithDetails(dealId);
    res.json(activities);
  });
  
  app.get("/api/people/:id/activities", async (req, res) => {
    const personId = parseInt(req.params.id);
    const activities = await storage.getActivitiesByPersonWithDetails(personId);
    res.json(activities);
  });
  
  app.post("/api/activities", async (req, res) => {
    try {
      const data = insertActivitySchema.parse(req.body);
      const activity = await storage.createActivity(data);
      
      // Handle notifications for all activity types if requested
      if (data.notifyOthers && data.notifyUsers) {
        try {
          const userIds = data.notifyUsers.split(',').map(id => parseInt(id));
          
          // Get the user details of who created the activity
          const currentUser = req.user as Express.User | undefined;
          const creator = data.createdBy 
            ? await storage.getUser(data.createdBy) 
            : (currentUser ? await storage.getUser(currentUser.id) : null);
          
          // Get deal details for better context in notification (if dealId is provided)
          const deal = data.dealId ? await storage.getDeal(data.dealId) : null;
          
          // Get related person if any
          const personInfo = data.personId ? await storage.getPerson(data.personId) : null;
          
          for (const userId of userIds) {
            const user = await storage.getUser(userId);
            if (user && user.email) {
              // Determine context for the notification
              let contextDesc = '';
              if (deal) {
                contextDesc = `deal ${deal.title}`;
              } 
              if (personInfo) {
                contextDesc = contextDesc 
                  ? `${contextDesc} related to ${personInfo.contactName}`
                  : `contact ${personInfo.contactName}`;
              }
              
              const subject = `${creator ? creator.firstName + ' ' + creator.lastName : 'Someone'} added a ${data.type} to ${contextDesc || 'your CRM'}`;
              
              // Create a detailed message for the notification
              const message = `
                <h3>New Activity: ${data.type}</h3>
                ${deal ? `<p><strong>Deal:</strong> ${deal.title}</p>` : ''}
                ${personInfo ? `<p><strong>Contact:</strong> ${personInfo.contactName}</p>` : ''}
                <p><strong>Added by:</strong> ${creator ? `${creator.firstName} ${creator.lastName}` : 'Unknown'}</p>
                <p><strong>Details:</strong></p>
                <div style="padding: 10px; border-left: 3px solid #ccc;">
                  ${data.description || 'No description provided'}
                </div>
              `;
              
              try {
                // Check if the user has Gmail integration enabled
                if (currentUser) {
                  const gmailCredentials = await storage.getGmailCredentialsByUserId(currentUser.id);
                  
                  if (gmailCredentials && gmailCredentials.enabled) {
                    try {
                      // If Gmail is enabled, use it to send the email
                      const { sendGmailEmail } = await import('./gmail');
                      await sendGmailEmail(
                        gmailCredentials,
                        user.email,
                        subject,
                        message
                      );
                      continue;
                    } catch (gmailError) {
                      console.error('Error sending email via Gmail:', gmailError);
                      // Fall back to SendGrid if Gmail fails
                    }
                  }
                }
                
                // Otherwise use SendGrid
                const { sendEmail } = await import('./email');
                await sendEmail({
                  to: user.email,
                  subject: subject,
                  html: message,
                  text: message
                });
              } catch (emailError) {
                console.error('Error sending notification email:', emailError);
              }
            }
          }
        } catch (notifyError) {
          console.error('Error notifying other users:', notifyError);
        }
      }
      
      res.status(201).json(activity);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid activity data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create activity" });
    }
  });
  
  app.put("/api/activities/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertActivitySchema.partial().parse(req.body);
      const activity = await storage.updateActivity(id, data);
      
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      
      res.json(activity);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid activity data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update activity" });
    }
  });
  
  app.delete("/api/activities/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteActivity(id);
    
    if (!success) {
      return res.status(404).json({ message: "Activity not found" });
    }
    
    res.status(204).end();
  });
  

  
  // Dashboard stats
  app.get("/api/stats/dashboard", async (req, res) => {
    const people = await storage.getPeople();
    const deals = await storage.getDeals();
    const tasks = await storage.getTasks();
    
    const totalLeads = people.length;
    
    const activeDeals = deals.filter(deal => 
      deal.stage !== 'Won' && deal.stage !== 'Lost'
    ).length;
    
    const dealsWon = deals.filter(deal => deal.stage === 'Won').length;
    
    // Calculate projected revenue from active deals
    const projectedRevenue = deals
      .filter(deal => deal.stage !== 'Lost')
      .reduce((sum, deal) => sum + (deal.amount || 0), 0);
    
    const upcomingTasks = await storage.getUpcomingTasks(7);
    
    // Get deals by stage for pipeline visualization
    const pipelineStages = ['Lead', 'Contacted', 'Demo Scheduled', 'Proposal', 'Negotiation', 'Won', 'Lost'];
    const dealsByStage: { [stage: string]: { count: number, deals: Deal[], amount: number} } = {};
    
    for (const stage of pipelineStages) {
      const stageDeals = await storage.getDealsByStage(stage);
      const stageAmount = stageDeals.reduce((sum, deal) => sum + (deal.amount || 0), 0);
      
      dealsByStage[stage] = {
        count: stageDeals.length,
        deals: stageDeals,
        amount: stageAmount
      };
    }
    
    // Get recent deals (last 5 updated deals)
    const recentDeals = [...deals]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
    
    res.json({
      totalLeads,
      activeDeals,
      dealsWon,
      projectedRevenue,
      upcomingTasks,
      dealsByStage,
      recentDeals
    });
  });

  // Saved table views routes
  app.get("/api/saved-views/:tableType", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { db } = await import("./db");
      const { savedTableViews } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      
      const { tableType } = req.params;
      const views = await db.select()
        .from(savedTableViews)
        .where(and(
          eq(savedTableViews.userId, req.user!.id),
          eq(savedTableViews.tableType, tableType)
        ))
        .orderBy(savedTableViews.name);
      
      res.json(views);
    } catch (error) {
      console.error("Error fetching saved views:", error);
      // Return empty array instead of error to prevent UI breaking
      res.json([]);
    }
  });

  app.post("/api/saved-views", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { db } = await import("./db");
      const { savedTableViews, insertSavedTableViewSchema } = await import("@shared/schema");
      
      console.log("Saving view with data:", req.body);
      
      const validatedData = insertSavedTableViewSchema.parse({
        ...req.body,
        userId: req.user!.id
      });

      const [savedView] = await db.insert(savedTableViews)
        .values(validatedData)
        .returning();

      console.log("Successfully saved view:", savedView);
      res.status(201).json(savedView);
    } catch (error) {
      console.error("Error saving table view:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid view data", details: error.errors });
      }
      res.status(503).json({ error: "Database connectivity issues. Please try again later." });
    }
  });

  app.put("/api/saved-views/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { db } = await import("./db");
      const { savedTableViews, insertSavedTableViewSchema } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      
      const { id } = req.params;
      const validatedData = insertSavedTableViewSchema.parse({
        ...req.body,
        userId: req.user!.id
      });

      const [updatedView] = await db.update(savedTableViews)
        .set({ ...validatedData, updatedAt: new Date() })
        .where(and(
          eq(savedTableViews.id, parseInt(id)),
          eq(savedTableViews.userId, req.user!.id)
        ))
        .returning();

      if (!updatedView) {
        return res.status(404).json({ error: "Saved view not found" });
      }

      res.json(updatedView);
    } catch (error) {
      console.error("Error updating saved view:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid view data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update saved view" });
    }
  });

  app.delete("/api/saved-views/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { db } = await import("./db");
      const { savedTableViews } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      
      const { id } = req.params;
      
      const [deletedView] = await db.delete(savedTableViews)
        .where(and(
          eq(savedTableViews.id, parseInt(id)),
          eq(savedTableViews.userId, req.user!.id)
        ))
        .returning();

      if (!deletedView) {
        return res.status(404).json({ error: "Saved view not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting saved view:", error);
      res.status(500).json({ error: "Failed to delete saved view" });
    }
  });

  // Table state persistence routes
  app.get("/api/table-state/:tableType", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { tableType } = req.params;
      const userId = req.user!.id;
      
      const tableState = await storage.getUserTableState(userId, tableType);
      
      if (!tableState) {
        // Return default state with appropriate columns based on table type
        const defaultColumns = tableType === 'deals' 
          ? ['title', 'product', 'value', 'stage', 'assignedTo', 'created']
          : ['company', 'contactName', 'email', 'phone', 'assignedTo', 'created'];
          
        const defaultState = {
          visibleColumns: defaultColumns,
          filters: {},
          pagination: { pageLength: 25, currentPage: 0 },
          sorting: []
        };
        return res.json(defaultState);
      }
      
      // Ensure we have visible columns, use defaults if empty
      const visibleColumns = tableState.visibleColumns?.length > 0 
        ? tableState.visibleColumns 
        : (tableType === 'deals' 
          ? ['title', 'product', 'value', 'stage', 'assignedTo', 'created']
          : ['company', 'contactName', 'email', 'phone', 'assignedTo', 'created']);

      res.json({
        visibleColumns,
        filters: tableState.filters || {},
        pagination: tableState.pagination || { pageLength: 25, currentPage: 0 },
        sorting: tableState.sorting || []
      });
    } catch (error) {
      console.error("Error fetching table state:", error);
      res.status(500).json({ error: "Failed to fetch table state" });
    }
  });

  app.post("/api/table-state", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { tableType, visibleColumns, filters, pagination, sorting } = req.body;
      const userId = req.user!.id;
      
      console.log("Saving table state for user", userId, "tableType", tableType, "data:", req.body);
      
      if (!tableType || !visibleColumns) {
        return res.status(400).json({ error: "Missing required fields: tableType and visibleColumns" });
      }
      
      const tableState = await storage.saveUserTableState({
        userId,
        tableType,
        visibleColumns: visibleColumns || [],
        filters: filters || {},
        pagination: pagination || { pageLength: 25, currentPage: 0 },
        sorting: sorting || []
      });
      
      console.log("Successfully saved table state:", tableState);
      
      // Ensure we return valid columns
      const returnColumns = tableState.visibleColumns?.length > 0 
        ? tableState.visibleColumns 
        : (tableType === 'deals' 
          ? ['title', 'product', 'value', 'stage', 'assignedTo', 'created']
          : ['company', 'contactName', 'email', 'phone', 'assignedTo', 'created']);

      res.json({
        visibleColumns: returnColumns,
        filters: tableState.filters || {},
        pagination: tableState.pagination || { pageLength: 25, currentPage: 0 },
        sorting: tableState.sorting || []
      });
    } catch (error) {
      console.error("Error saving table state:", error);
      res.status(500).json({ error: "Failed to save table state", details: error.message });
    }
  });

  // Apply authentication middleware to protect API routes that haven't been protected by setupAuth
  // Note: All /api/auth/* routes are handled separately in setupAuth
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    // Skip for auth-related routes that are already handled
    if (req.path.startsWith("/auth/") || req.path === "/auth") {
      return next();
    }
    
    // Skip for invitation validation which is a public endpoint
    if (req.path.startsWith("/invitations/validate/")) {
      return next();
    }
    
    // Check authentication for all other routes
    isAuthenticated(req, res, next);
  });
  
  // Admin routes
  app.get("/api/admin/lead-sources", async (req, res) => {
    const leadSources = await storage.getLeadSources();
    res.json(leadSources);
  });
  
  // Gmail integration routes
  app.use("/api/gmail", gmailRouter);
  
  // Company Settings routes
  app.get("/api/company", isAuthenticated, async (req, res) => {
    try {
      const settings = await storage.getCompanySettings();
      // Return empty object if no settings exist yet
      res.json(settings || {});
    } catch (error) {
      console.error("Error fetching company settings:", error);
      res.status(500).json({ message: "Failed to fetch company settings" });
    }
  });
  
  app.put("/api/company", isAuthenticated, isManager, async (req, res) => {
    try {
      if (!req.body) {
        return res.status(400).json({ message: "Missing company settings data" });
      }
      
      const settings = req.body;
      const updatedSettings = await storage.updateCompanySettings(settings);
      
      if (!updatedSettings) {
        return res.status(500).json({ message: "Failed to update company settings" });
      }
      
      res.json(updatedSettings);
    } catch (error) {
      console.error("Error updating company settings:", error);
      res.status(500).json({ 
        message: error instanceof Error 
          ? error.message
          : "Failed to update company settings" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
