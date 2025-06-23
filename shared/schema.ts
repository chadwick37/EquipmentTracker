import { pgTable, text, serial, integer, boolean, jsonb, timestamp, real, pgEnum, unique } from "drizzle-orm/pg-core";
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

// Users table - authentication, access control, and salesperson info all in one
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  role: userRoleEnum("role").notNull().default("salesperson"),
  phone: text("phone"),
  website: text("website"),
  storeAddress: text("store_address"),
  jobTitle: text("job_title"),
  avatarUrl: text("avatar_url"),
  active: boolean("active").notNull().default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
});

// User Notification Preferences table
export const userNotificationPreferences = pgTable("user_notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  leadAssignments: boolean("lead_assignments").notNull().default(true),
  dealUpdates: boolean("deal_updates").notNull().default(true),
  taskReminders: boolean("task_reminders").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserNotificationPreferencesSchema = createInsertSchema(userNotificationPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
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
  assignedTo: integer("assigned_to").references(() => users.id),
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
  assignedTo: integer("assigned_to").references(() => users.id),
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
  assignedTo: integer("assigned_to").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});

// Saved table views
export const savedTableViews = pgTable("saved_table_views", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  userId: integer("user_id").references(() => users.id),
  tableType: text("table_type").notNull(), // 'deals' or 'people'
  visibleColumns: jsonb("visible_columns").$type<string[]>().notNull(),
  filters: jsonb("filters").$type<Record<string, any>>(),
  sortConfig: jsonb("sort_config").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSavedTableViewSchema = createInsertSchema(savedTableViews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Activities table
export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  type: activityTypeEnum("type").notNull(),
  title: text("title"), // Made optional
  description: text("description"),
  dealId: integer("deal_id").references(() => deals.id),
  personId: integer("person_id").references(() => people.id),
  createdBy: integer("created_by").references(() => users.id),
  notifyOthers: boolean("notify_others").default(false),
  notifyUsers: text("notify_users"), // Store user IDs as comma-separated string
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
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

// Gmail Credentials table - for storing OAuth tokens
export const gmailCredentials = pgTable("gmail_credentials", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  email: text("email").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiryDate: timestamp("expiry_date").notNull(),
  scope: text("scope").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertGmailCredentialsSchema = createInsertSchema(gmailCredentials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncedAt: true,
});

// Email Messages table - for storing synced emails
export const emailMessages = pgTable("email_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  personId: integer("person_id").references(() => people.id),
  gmailMessageId: text("gmail_message_id").notNull().unique(),
  threadId: text("thread_id").notNull(),
  subject: text("subject"),
  snippet: text("snippet"),
  bodyHtml: text("body_html"),
  bodyText: text("body_text"),
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name"),
  toEmail: text("to_email").notNull(), 
  toName: text("to_name"),
  date: timestamp("date").notNull(),
  isInbound: boolean("is_inbound").notNull(),
  activityId: integer("activity_id").references(() => activities.id),
  processed: boolean("processed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEmailMessageSchema = createInsertSchema(emailMessages).omit({
  id: true,
  createdAt: true,
});

// Types
export type Person = typeof people.$inferSelect;
export type InsertPerson = z.infer<typeof insertPersonSchema>;

export type LeadSource = typeof leadSources.$inferSelect;
export type InsertLeadSource = z.infer<typeof insertLeadSourceSchema>;

export type DealPerson = typeof dealPeople.$inferSelect;
export type InsertDealPerson = z.infer<typeof insertDealPersonSchema>;

export type Deal = typeof deals.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;

export type GmailCredentials = typeof gmailCredentials.$inferSelect;
export type InsertGmailCredentials = z.infer<typeof insertGmailCredentialsSchema>;

export type EmailMessage = typeof emailMessages.$inferSelect;
export type InsertEmailMessage = z.infer<typeof insertEmailMessageSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type SavedTableView = typeof savedTableViews.$inferSelect;
export type InsertSavedTableView = z.infer<typeof insertSavedTableViewSchema>;

export type UserNotificationPreferences = typeof userNotificationPreferences.$inferSelect;
export type InsertUserNotificationPreferences = z.infer<typeof insertUserNotificationPreferencesSchema>;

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

// Company Settings table
export const companySettings = pgTable("company_settings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  industry: text("industry"),
  address: text("address"),
  phone: text("phone"),
  website: text("website"),
  logoUrl: text("logo_url"),
  facebookUrl: text("facebook_url"),
  instagramUrl: text("instagram_url"),
  linkedinUrl: text("linkedin_url"),
  supportEmail: text("support_email"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const companySettingsSchema = createInsertSchema(companySettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCompanySettings = z.infer<typeof companySettingsSchema>;
export type CompanySettings = typeof companySettings.$inferSelect;

// Saved table views table
export const savedTableViews = pgTable("saved_table_views", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  tableType: text("table_type").notNull(), // 'people' or 'deals'
  visibleColumns: jsonb("visible_columns").$type<string[]>().notNull(),
  filters: jsonb("filters").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const userTableStates = pgTable("user_table_states", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tableType: text("table_type").notNull(), // 'people' or 'deals'
  visibleColumns: jsonb("visible_columns").$type<string[]>().notNull(),
  filters: jsonb("filters").$type<Record<string, any>>().default({}),
  pagination: jsonb("pagination").$type<{
    pageLength: number;
    currentPage: number;
  }>().default({ pageLength: 25, currentPage: 0 }),
  sorting: jsonb("sorting").$type<{
    column: string;
    direction: 'asc' | 'desc';
  }[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  uniqueUserTable: unique().on(table.userId, table.tableType)
}));

export const insertSavedTableViewSchema = createInsertSchema(savedTableViews).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertUserTableStateSchema = createInsertSchema(userTableStates).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export type SavedTableView = typeof savedTableViews.$inferSelect;
export type InsertSavedTableView = z.infer<typeof insertSavedTableViewSchema>;
export type UserTableState = typeof userTableStates.$inferSelect;
export type InsertUserTableState = z.infer<typeof insertUserTableStateSchema>;
