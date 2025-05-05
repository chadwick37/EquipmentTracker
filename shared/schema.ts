import { pgTable, text, serial, integer, boolean, jsonb, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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

// Lead table
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  company: text("company").notNull(),
  contactName: text("contact_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  source: text("source"),
  notes: text("notes"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  type: text("type"), // Agriculture or Equipment
  status: text("status").notNull().default("New"), // New, Contacted, Qualified, Disqualified
  assignedTo: integer("assigned_to").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Deal table
export const deals = pgTable("deals", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  leadId: integer("lead_id").references(() => leads.id),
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
  leadId: integer("lead_id").references(() => leads.id),
  assignedTo: integer("assigned_to").references(() => salespersons.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});

// Types
export type Salesperson = typeof salespersons.$inferSelect;
export type InsertSalesperson = z.infer<typeof insertSalespersonSchema>;

export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

export type Deal = typeof deals.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

// Extended schemas with relationships
export const leadWithDealsSchema = z.object({
  ...createInsertSchema(leads).shape,
  deals: z.array(createInsertSchema(deals)).optional(),
});

export const dealWithTasksSchema = z.object({
  ...createInsertSchema(deals).shape,
  tasks: z.array(createInsertSchema(tasks)).optional(),
});

export type LeadWithDeals = z.infer<typeof leadWithDealsSchema>;
export type DealWithTasks = z.infer<typeof dealWithTasksSchema>;
