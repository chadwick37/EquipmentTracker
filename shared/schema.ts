import { pgTable, text, serial, integer, boolean, jsonb, timestamp, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Activity Type Enum
export const activityTypeEnum = pgEnum('activity_type', [
  'Appointment',
  'Cold Call', 
  'Phone Call',
  'Voicemail',
  'Text Message',
  'Note',
  'Email'
]);

// User Role Enum
export const userRoleEnum = pgEnum('user_role', [
  'salesperson',
  'manager'
]);

// User Invitation Status Enum
export const invitationStatusEnum = pgEnum('invitation_status', [
  'pending',
  'accepted',
  'expired'
]);

// Salesperson table
export const salespersons = pgTable("salespersons", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
});

export const insertSalespersonSchema = createInsertSchema(salespersons).omit({
  id: true,
});

// People table (renamed from Leads)
export const people = pgTable("people", {
  id: serial("id").primaryKey(),
  company: text("company"),
  contactName: text("contact_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  notes: text("notes"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  type: text("type"), // Agriculture or Equipment
  status: text("status").notNull().default("Active"), // Active, Inactive
  assignedTo: integer("assigned_to").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPersonSchema = createInsertSchema(people).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Lead Source table
export const leadSources = pgTable("lead_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLeadSourceSchema = createInsertSchema(leadSources).omit({
  id: true,
  createdAt: true,
});

// Deal People junction table (for many-to-many relationship)
export const dealPeople = pgTable("deal_people", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  personId: integer("person_id").notNull().references(() => people.id),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDealPersonSchema = createInsertSchema(dealPeople).omit({
  id: true,
  createdAt: true,
});

// Deal table
export const deals = pgTable("deals", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  sourceId: integer("source_id").notNull().references(() => leadSources.id),
  amount: real("amount"),
  product: text("product").notNull(),
  stage: text("stage").notNull().default("Lead"), // Lead, Contacted, Demo Scheduled, Proposal, Negotiation, Won, Lost
  type: text("type"), // Agriculture or Equipment
  notes: text("notes"),
  assignedTo: integer("assigned_to").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  closedAt: timestamp("closed_at"),
});

export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  closedAt: true,
});

// Task table
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  completed: boolean("completed").notNull().default(false),
  dealId: integer("deal_id").references(() => deals.id),
  personId: integer("person_id").references(() => people.id),
  assignedTo: integer("assigned_to").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});

// Activities table
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  type: activityTypeEnum("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  dealId: integer("deal_id").notNull().references(() => deals.id),
  personId: integer("person_id").references(() => people.id),
  createdBy: integer("created_by").references(() => salespersons.id),
  notifyOwner: boolean("notify_owner").default(false),
  emailSent: boolean("email_sent").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
  emailSent: true,
});

// Users table - authenticaton and access control
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  role: userRoleEnum("role").notNull().default("salesperson"),
  avatarUrl: text("avatar_url"),
  active: boolean("active").notNull().default(true),
  lastLogin: timestamp("last_login"),
  salespersonId: integer("salesperson_id").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
});

// User Invitations table - for inviting new users
export const invitations = pgTable("invitations", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  token: text("token").notNull().unique(),
  role: userRoleEnum("role").notNull().default("salesperson"),
  status: invitationStatusEnum("status").notNull().default("pending"),
  expiresAt: timestamp("expires_at").notNull(),
  invitedBy: integer("invited_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertInvitationSchema = createInsertSchema(invitations).omit({
  id: true,
  token: true,
  status: true,
  expiresAt: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type Salesperson = typeof salespersons.$inferSelect;
export type InsertSalesperson = z.infer<typeof insertSalespersonSchema>;

export type Person = typeof people.$inferSelect;
export type InsertPerson = z.infer<typeof insertPersonSchema>;

export type LeadSource = typeof leadSources.$inferSelect;
export type InsertLeadSource = z.infer<typeof insertLeadSourceSchema>;

export type DealPerson = typeof dealPeople.$inferSelect;
export type InsertDealPerson = z.infer<typeof insertDealPersonSchema>;

export type Deal = typeof deals.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = z.infer<typeof insertInvitationSchema>;

// Extended schemas with relationships
export const personWithDealsSchema = z.object({
  ...createInsertSchema(people).shape,
  deals: z.array(createInsertSchema(deals)).optional(),
});

export const dealWithTasksSchema = z.object({
  ...createInsertSchema(deals).shape,
  tasks: z.array(createInsertSchema(tasks)).optional(),
  people: z.array(z.object({
    ...createInsertSchema(people).shape,
    isPrimary: z.boolean().optional(),
  })).optional(),
});

export const dealWithPeopleSchema = z.object({
  ...createInsertSchema(deals).shape,
  people: z.array(z.object({
    ...createInsertSchema(people).shape,
    isPrimary: z.boolean().optional(),
  })),
});

// Deal with activities schema
export const dealWithActivitiesSchema = z.object({
  ...createInsertSchema(deals).shape,
  activities: z.array(z.object({
    ...createInsertSchema(activities).shape,
    createdByName: z.string().optional(),
    personName: z.string().optional(),
  })).optional(),
});

export type PersonWithDeals = z.infer<typeof personWithDealsSchema>;
export type DealWithTasks = z.infer<typeof dealWithTasksSchema>;
export type DealWithPeople = z.infer<typeof dealWithPeopleSchema>;
export type DealWithActivities = z.infer<typeof dealWithActivitiesSchema>;
