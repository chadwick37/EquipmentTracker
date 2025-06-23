import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import {
  Person, InsertPerson,
  LeadSource, InsertLeadSource,
  Deal, InsertDeal,
  DealPerson, InsertDealPerson,
  Task, InsertTask,
  Activity, InsertActivity,
  User, InsertUser,
  Invitation, InsertInvitation,
  GmailCredentials, InsertGmailCredentials,
  EmailMessage, InsertEmailMessage,
  CompanySettings, InsertCompanySettings,
  UserNotificationPreferences, InsertUserNotificationPreferences
} from "@shared/schema";

export interface IStorage {
  // These methods remain for backward compatibility - they forward to user methods
  getSalespersons(): Promise<User[]>; // Returns users formatted as salespersons
  getSalesperson(id: number): Promise<User | undefined>; // Returns a user formatted as salesperson
  createSalesperson(salesperson: InsertUser): Promise<User>; // Creates a user with salesperson role
  updateSalesperson(id: number, salesperson: Partial<InsertUser>): Promise<User | undefined>; // Updates user with salesperson role
  deleteSalesperson(id: number): Promise<boolean>; // Deletes a user
  
  // People methods
  getPeople(): Promise<Person[]>;
  getPerson(id: number): Promise<Person | undefined>;
  createPerson(person: InsertPerson): Promise<Person>;
  updatePerson(id: number, person: Partial<InsertPerson>): Promise<Person | undefined>;
  deletePerson(id: number): Promise<boolean>;
  getPeopleByAssignee(assignedTo: number): Promise<Person[]>;
  
  // Lead Source methods
  getLeadSources(): Promise<LeadSource[]>;
  getLeadSource(id: number): Promise<LeadSource | undefined>;
  createLeadSource(source: InsertLeadSource): Promise<LeadSource>;
  updateLeadSource(id: number, source: Partial<InsertLeadSource>): Promise<LeadSource | undefined>;
  deleteLeadSource(id: number): Promise<boolean>;
  
  // Deal methods
  getDeals(): Promise<Deal[]>;
  getDeal(id: number): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: number, deal: Partial<InsertDeal>): Promise<Deal | undefined>;
  deleteDeal(id: number): Promise<boolean>;
  getDealsByAssignee(assignedTo: number): Promise<Deal[]>;
  getDealsByStage(stage: string): Promise<Deal[]>;
  
  // Deal-Person methods
  getDealPeople(dealId: number): Promise<DealPerson[]>;
  getDealPeopleWithDetails(dealId: number): Promise<Array<DealPerson & { person: Person }>>;
  addPersonToDeal(dealPerson: InsertDealPerson): Promise<DealPerson>;
  removePersonFromDeal(dealId: number, personId: number): Promise<boolean>;
  setPersonAsPrimary(dealId: number, personId: number): Promise<boolean>;
  getPersonDeals(personId: number): Promise<Deal[]>;
  
  // Task methods
  getTasks(): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<boolean>;
  getTasksByAssignee(assignedTo: number): Promise<Task[]>;
  getTasksByDeal(dealId: number): Promise<Task[]>;
  getTasksByPerson(personId: number): Promise<Task[]>;
  getUpcomingTasks(days: number): Promise<Task[]>;
  
  // Activity methods
  getActivities(): Promise<Activity[]>;
  getActivity(id: number): Promise<Activity | undefined>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: number, activity: Partial<InsertActivity>): Promise<Activity | undefined>;
  deleteActivity(id: number): Promise<boolean>;
  getActivitiesByDeal(dealId: number): Promise<Activity[]>;
  getActivitiesByPerson(personId: number): Promise<Activity[]>;
  getActivityWithDetails(id: number): Promise<Activity & { person?: Person, createdBy?: User } | undefined>;
  getActivitiesByDealWithDetails(dealId: number): Promise<Array<Activity & { person?: Person, createdBy?: User }>>;
  getActivitiesByPersonWithDetails(personId: number): Promise<Array<Activity & { person?: Person, createdBy?: User, deal?: Deal }>>;
  
  // User methods
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  updateLastLogin(id: number): Promise<User | undefined>;
  
  // Invitation methods
  getInvitations(): Promise<Invitation[]>;
  getInvitation(id: number): Promise<Invitation | undefined>;
  getInvitationByToken(token: string): Promise<Invitation | undefined>;
  getInvitationByEmail(email: string): Promise<Invitation | undefined>;
  createInvitation(data: Omit<InsertInvitation, 'token' | 'status' | 'expiresAt'> & { token: string, expiresAt: Date }): Promise<Invitation>;
  updateInvitationStatus(id: number, status: 'pending' | 'accepted' | 'expired'): Promise<Invitation | undefined>;
  deleteInvitation(id: number): Promise<boolean>;
  
  // Gmail Credentials methods
  getGmailCredentials(id: number): Promise<GmailCredentials | undefined>;
  getGmailCredentialsByUserId(userId: number): Promise<GmailCredentials | undefined>;
  createGmailCredentials(credentials: InsertGmailCredentials): Promise<GmailCredentials>;
  updateGmailCredentials(id: number, credentials: Partial<InsertGmailCredentials>): Promise<GmailCredentials | undefined>;
  deleteGmailCredentials(id: number): Promise<boolean>;
  enableGmailCredentials(id: number, enabled: boolean): Promise<GmailCredentials | undefined>;
  
  // Email Messages methods
  getEmailMessages(userId: number): Promise<EmailMessage[]>;
  getEmailMessage(id: number): Promise<EmailMessage | undefined>;
  getEmailMessageByGmailId(gmailMessageId: string): Promise<EmailMessage | undefined>;
  getEmailMessagesByPersonId(personId: number): Promise<EmailMessage[]>;
  createEmailMessage(message: InsertEmailMessage): Promise<EmailMessage>;
  updateEmailMessage(id: number, message: Partial<InsertEmailMessage>): Promise<EmailMessage | undefined>;
  deleteEmailMessage(id: number): Promise<boolean>;
  
  // Additional Person methods for email integration
  getPersonByEmail(email: string): Promise<Person | undefined>;
  
  // Company Settings methods
  getCompanySettings(): Promise<CompanySettings | undefined>;
  updateCompanySettings(settings: Partial<InsertCompanySettings>): Promise<CompanySettings | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Salesperson methods (now mapped to users)
  async getSalespersons(): Promise<User[]> {
    // Redirecting this to get all active users - clients can filter by role
    return await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.active, true));
  }

  async getSalesperson(id: number): Promise<User | undefined> {
    // Redirect to getUser
    return this.getUser(id);
  }

  async createSalesperson(salesperson: InsertUser): Promise<User> {
    // Redirect to createUser, ensuring role is set to salesperson
    const userToCreate = {
      ...salesperson,
      role: "salesperson" as const
    };
    return this.createUser(userToCreate);
  }

  async updateSalesperson(id: number, salesperson: Partial<InsertUser>): Promise<User | undefined> {
    // Redirect to updateUser
    return this.updateUser(id, salesperson);
  }

  async deleteSalesperson(id: number): Promise<boolean> {
    // Redirect to deleteUser
    return this.deleteUser(id);
  }

  // People methods
  async getPeople(): Promise<Person[]> {
    return await db.select().from(schema.people);
  }

  async getPerson(id: number): Promise<Person | undefined> {
    const [person] = await db.select().from(schema.people).where(eq(schema.people.id, id));
    return person;
  }

  async createPerson(person: InsertPerson): Promise<Person> {
    const [newPerson] = await db.insert(schema.people).values(person).returning();
    return newPerson;
  }

  async updatePerson(id: number, person: Partial<InsertPerson>): Promise<Person | undefined> {
    const [updatedPerson] = await db
      .update(schema.people)
      .set(person)
      .where(eq(schema.people.id, id))
      .returning();
    return updatedPerson;
  }

  async deletePerson(id: number): Promise<boolean> {
    const result = await db.delete(schema.people).where(eq(schema.people.id, id));
    return !!result;
  }

  async getPeopleByAssignee(assignedTo: number): Promise<Person[]> {
    return await db
      .select()
      .from(schema.people)
      .where(eq(schema.people.assignedTo, assignedTo));
  }

  // Lead Source methods
  async getLeadSources(): Promise<LeadSource[]> {
    return await db.select().from(schema.leadSources);
  }

  async getLeadSource(id: number): Promise<LeadSource | undefined> {
    const [source] = await db.select().from(schema.leadSources).where(eq(schema.leadSources.id, id));
    return source;
  }

  async createLeadSource(source: InsertLeadSource): Promise<LeadSource> {
    const [newSource] = await db.insert(schema.leadSources).values(source).returning();
    return newSource;
  }

  async updateLeadSource(id: number, source: Partial<InsertLeadSource>): Promise<LeadSource | undefined> {
    const [updatedSource] = await db
      .update(schema.leadSources)
      .set(source)
      .where(eq(schema.leadSources.id, id))
      .returning();
    return updatedSource;
  }

  async deleteLeadSource(id: number): Promise<boolean> {
    const result = await db.delete(schema.leadSources).where(eq(schema.leadSources.id, id));
    return !!result;
  }

  // Deal methods
  async getDeals(): Promise<Deal[]> {
    return await db.select().from(schema.deals);
  }

  async getDeal(id: number): Promise<Deal | undefined> {
    const [deal] = await db.select().from(schema.deals).where(eq(schema.deals.id, id));
    return deal;
  }

  async createDeal(deal: InsertDeal): Promise<Deal> {
    const [newDeal] = await db.insert(schema.deals).values(deal).returning();
    return newDeal;
  }

  async updateDeal(id: number, deal: Partial<InsertDeal>): Promise<Deal | undefined> {
    const [updatedDeal] = await db
      .update(schema.deals)
      .set(deal)
      .where(eq(schema.deals.id, id))
      .returning();
    return updatedDeal;
  }

  async deleteDeal(id: number): Promise<boolean> {
    const result = await db.delete(schema.deals).where(eq(schema.deals.id, id));
    return !!result;
  }

  async getDealsByAssignee(assignedTo: number): Promise<Deal[]> {
    return await db
      .select()
      .from(schema.deals)
      .where(eq(schema.deals.assignedTo, assignedTo));
  }

  async getDealsByStage(stage: string): Promise<Deal[]> {
    return await db
      .select()
      .from(schema.deals)
      .where(eq(schema.deals.stage, stage));
  }

  // Deal-Person methods
  async getDealPeople(dealId: number): Promise<DealPerson[]> {
    return await db
      .select()
      .from(schema.dealPeople)
      .where(eq(schema.dealPeople.dealId, dealId));
  }

  async getDealPeopleWithDetails(dealId: number): Promise<Array<DealPerson & { person: Person }>> {
    const result = await db
      .select({
        dealPerson: schema.dealPeople,
        person: schema.people,
      })
      .from(schema.dealPeople)
      .where(eq(schema.dealPeople.dealId, dealId))
      .innerJoin(schema.people, eq(schema.dealPeople.personId, schema.people.id));

    return result.map(({ dealPerson, person }) => ({ ...dealPerson, person }));
  }

  async addPersonToDeal(dealPerson: InsertDealPerson): Promise<DealPerson> {
    const [newDealPerson] = await db.insert(schema.dealPeople).values(dealPerson).returning();
    return newDealPerson;
  }

  async removePersonFromDeal(dealId: number, personId: number): Promise<boolean> {
    const result = await db
      .delete(schema.dealPeople)
      .where(
        and(
          eq(schema.dealPeople.dealId, dealId),
          eq(schema.dealPeople.personId, personId)
        )
      );
    return !!result;
  }

  async setPersonAsPrimary(dealId: number, personId: number): Promise<boolean> {
    // First, set all as not primary
    await db
      .update(schema.dealPeople)
      .set({ isPrimary: false })
      .where(eq(schema.dealPeople.dealId, dealId));

    // Then set the selected one as primary
    const [updated] = await db
      .update(schema.dealPeople)
      .set({ isPrimary: true })
      .where(
        and(
          eq(schema.dealPeople.dealId, dealId),
          eq(schema.dealPeople.personId, personId)
        )
      )
      .returning();

    return !!updated;
  }

  async getPersonDeals(personId: number): Promise<Deal[]> {
    const result = await db
      .select({
        deal: schema.deals,
      })
      .from(schema.dealPeople)
      .where(eq(schema.dealPeople.personId, personId))
      .innerJoin(schema.deals, eq(schema.dealPeople.dealId, schema.deals.id));

    return result.map(({ deal }) => deal);
  }

  // Task methods
  async getTasks(): Promise<Task[]> {
    return await db.select().from(schema.tasks);
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(schema.tasks).where(eq(schema.tasks.id, id));
    return task;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(schema.tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: number, task: Partial<InsertTask>): Promise<Task | undefined> {
    const [updatedTask] = await db
      .update(schema.tasks)
      .set(task)
      .where(eq(schema.tasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: number): Promise<boolean> {
    const result = await db.delete(schema.tasks).where(eq(schema.tasks.id, id));
    return !!result;
  }

  async getTasksByAssignee(assignedTo: number): Promise<Task[]> {
    return await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.assignedTo, assignedTo));
  }

  async getTasksByDeal(dealId: number): Promise<Task[]> {
    return await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.dealId, dealId));
  }

  async getTasksByPerson(personId: number): Promise<Task[]> {
    return await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.personId, personId));
  }

  async getUpcomingTasks(days: number): Promise<Task[]> {
    const currentDate = new Date();
    const futureDate = new Date();
    futureDate.setDate(currentDate.getDate() + days);

    return await db
      .select()
      .from(schema.tasks)
      .where(
        and(
          eq(schema.tasks.completed, false),
          // This would need more date/time handling in SQL
          // For now, we'll do client-side filtering
        )
      );
  }
  
  // Activity methods
  async getActivities(): Promise<Activity[]> {
    return await db
      .select()
      .from(schema.activities)
      .orderBy(desc(schema.activities.createdAt));
  }

  async getActivity(id: number): Promise<Activity | undefined> {
    const [activity] = await db
      .select()
      .from(schema.activities)
      .where(eq(schema.activities.id, id));
    return activity;
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [newActivity] = await db
      .insert(schema.activities)
      .values(activity)
      .returning();
    return newActivity;
  }

  async updateActivity(id: number, activity: Partial<InsertActivity>): Promise<Activity | undefined> {
    const [updatedActivity] = await db
      .update(schema.activities)
      .set(activity)
      .where(eq(schema.activities.id, id))
      .returning();
    return updatedActivity;
  }

  async deleteActivity(id: number): Promise<boolean> {
    const result = await db
      .delete(schema.activities)
      .where(eq(schema.activities.id, id));
    return !!result;
  }

  async getActivitiesByDeal(dealId: number): Promise<Activity[]> {
    return await db
      .select()
      .from(schema.activities)
      .where(eq(schema.activities.dealId, dealId))
      .orderBy(desc(schema.activities.createdAt));
  }

  async getActivitiesByPerson(personId: number): Promise<Activity[]> {
    return await db
      .select()
      .from(schema.activities)
      .where(eq(schema.activities.personId, personId))
      .orderBy(desc(schema.activities.createdAt));
  }
  
  async getActivitiesByPersonWithDetails(personId: number): Promise<Array<Activity & { person?: Person, createdBy?: User, deal?: Deal }>> {
    const activities = await this.getActivitiesByPerson(personId);
    const activitiesWithDetails = [];

    for (const activity of activities) {
      // Get deal details if available
      let deal: Deal | undefined;
      if (activity.dealId) {
        [deal] = await db
          .select()
          .from(schema.deals)
          .where(eq(schema.deals.id, activity.dealId));
      }

      // Get creator details if available
      let createdBy: User | undefined;
      if (activity.createdBy) {
        [createdBy] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, activity.createdBy));
      }

      activitiesWithDetails.push({
        ...activity,
        deal,
        createdBy,
      });
    }

    return activitiesWithDetails;
  }

  async getActivityWithDetails(id: number): Promise<Activity & { person?: Person, createdBy?: User } | undefined> {
    const [activity] = await db
      .select()
      .from(schema.activities)
      .where(eq(schema.activities.id, id));

    if (!activity) {
      return undefined;
    }

    // Get person details if available
    let person: Person | undefined;
    if (activity.personId) {
      [person] = await db
        .select()
        .from(schema.people)
        .where(eq(schema.people.id, activity.personId));
    }

    // Get creator details if available
    let createdBy: User | undefined;
    if (activity.createdBy) {
      [createdBy] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, activity.createdBy));
    }

    return {
      ...activity,
      person,
      createdBy,
    };
  }

  async getActivitiesByDealWithDetails(dealId: number): Promise<Array<Activity & { person?: Person, createdBy?: User }>> {
    const activities = await this.getActivitiesByDeal(dealId);
    const activitiesWithDetails = [];

    for (const activity of activities) {
      // Get person details if available
      let person: Person | undefined;
      if (activity.personId) {
        [person] = await db
          .select()
          .from(schema.people)
          .where(eq(schema.people.id, activity.personId));
      }

      // Get creator details if available
      let createdBy: User | undefined;
      if (activity.createdBy) {
        [createdBy] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, activity.createdBy));
      }

      activitiesWithDetails.push({
        ...activity,
        person,
        createdBy,
      });
    }

    return activitiesWithDetails;
  }



  // User methods
  async getUsers(): Promise<User[]> {
    return await db.select().from(schema.users);
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(schema.users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(schema.users)
      .set(user)
      .where(eq(schema.users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUser(id: number): Promise<boolean> {
    const result = await db.delete(schema.users).where(eq(schema.users.id, id));
    return !!result;
  }

  async updateLastLogin(id: number): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(schema.users)
      .set({ lastLogin: new Date() })
      .where(eq(schema.users.id, id))
      .returning();
    return updatedUser;
  }

  // Invitation methods
  async getInvitations(): Promise<Invitation[]> {
    return await db.select().from(schema.invitations);
  }

  async getInvitation(id: number): Promise<Invitation | undefined> {
    const [invitation] = await db
      .select()
      .from(schema.invitations)
      .where(eq(schema.invitations.id, id));
    return invitation;
  }

  async getInvitationByToken(token: string): Promise<Invitation | undefined> {
    const [invitation] = await db
      .select()
      .from(schema.invitations)
      .where(eq(schema.invitations.token, token));
    return invitation;
  }

  async getInvitationByEmail(email: string): Promise<Invitation | undefined> {
    const [invitation] = await db
      .select()
      .from(schema.invitations)
      .where(eq(schema.invitations.email, email));
    return invitation;
  }

  async createInvitation(data: Omit<InsertInvitation, 'token' | 'status' | 'expiresAt'> & { token: string, expiresAt: Date }): Promise<Invitation> {
    const [invitation] = await db
      .insert(schema.invitations)
      .values({
        ...data,
        status: "pending",
      })
      .returning();
    return invitation;
  }

  async updateInvitationStatus(id: number, status: 'pending' | 'accepted' | 'expired'): Promise<Invitation | undefined> {
    const [invitation] = await db
      .update(schema.invitations)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.invitations.id, id))
      .returning();
    return invitation;
  }

  async deleteInvitation(id: number): Promise<boolean> {
    const result = await db.delete(schema.invitations).where(eq(schema.invitations.id, id));
    return !!result;
  }

  // Gmail Credentials methods
  async getGmailCredentials(id: number): Promise<GmailCredentials | undefined> {
    const [credentials] = await db
      .select()
      .from(schema.gmailCredentials)
      .where(eq(schema.gmailCredentials.id, id));
    return credentials;
  }

  async getGmailCredentialsByUserId(userId: number): Promise<GmailCredentials | undefined> {
    const [credentials] = await db
      .select()
      .from(schema.gmailCredentials)
      .where(eq(schema.gmailCredentials.userId, userId));
    return credentials;
  }

  async createGmailCredentials(credentials: InsertGmailCredentials): Promise<GmailCredentials> {
    const [newCredentials] = await db
      .insert(schema.gmailCredentials)
      .values(credentials)
      .returning();
    return newCredentials;
  }

  async updateGmailCredentials(id: number, credentials: Partial<InsertGmailCredentials>): Promise<GmailCredentials | undefined> {
    const [updatedCredentials] = await db
      .update(schema.gmailCredentials)
      .set(credentials)
      .where(eq(schema.gmailCredentials.id, id))
      .returning();
    return updatedCredentials;
  }

  async deleteGmailCredentials(id: number): Promise<boolean> {
    const result = await db
      .delete(schema.gmailCredentials)
      .where(eq(schema.gmailCredentials.id, id));
    return !!result;
  }

  async enableGmailCredentials(id: number, enabled: boolean): Promise<GmailCredentials | undefined> {
    const [updatedCredentials] = await db
      .update(schema.gmailCredentials)
      .set({ enabled })
      .where(eq(schema.gmailCredentials.id, id))
      .returning();
    return updatedCredentials;
  }

  // Email Messages methods
  async getEmailMessages(userId: number): Promise<EmailMessage[]> {
    return await db
      .select()
      .from(schema.emailMessages)
      .where(eq(schema.emailMessages.userId, userId))
      .orderBy(desc(schema.emailMessages.date));
  }

  async getEmailMessage(id: number): Promise<EmailMessage | undefined> {
    const [message] = await db
      .select()
      .from(schema.emailMessages)
      .where(eq(schema.emailMessages.id, id));
    return message;
  }

  async getEmailMessageByGmailId(gmailMessageId: string): Promise<EmailMessage | undefined> {
    const [message] = await db
      .select()
      .from(schema.emailMessages)
      .where(eq(schema.emailMessages.gmailMessageId, gmailMessageId));
    return message;
  }

  async getEmailMessagesByPersonId(personId: number): Promise<EmailMessage[]> {
    return await db
      .select()
      .from(schema.emailMessages)
      .where(eq(schema.emailMessages.personId, personId))
      .orderBy(desc(schema.emailMessages.date));
  }

  async createEmailMessage(message: InsertEmailMessage): Promise<EmailMessage> {
    const [newMessage] = await db
      .insert(schema.emailMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async updateEmailMessage(id: number, message: Partial<InsertEmailMessage>): Promise<EmailMessage | undefined> {
    const [updatedMessage] = await db
      .update(schema.emailMessages)
      .set(message)
      .where(eq(schema.emailMessages.id, id))
      .returning();
    return updatedMessage;
  }

  async deleteEmailMessage(id: number): Promise<boolean> {
    const result = await db
      .delete(schema.emailMessages)
      .where(eq(schema.emailMessages.id, id));
    return !!result;
  }

  // Additional Person methods for email integration
  async getPersonByEmail(email: string): Promise<Person | undefined> {
    const [person] = await db
      .select()
      .from(schema.people)
      .where(eq(schema.people.email, email));
    return person;
  }
  
  // Company settings methods
  async getCompanySettings(): Promise<CompanySettings | undefined> {
    const [settings] = await db
      .select()
      .from(schema.companySettings);
    return settings;
  }
  
  async updateCompanySettings(settings: Partial<InsertCompanySettings>): Promise<CompanySettings | undefined> {
    // Check if any settings exist
    const existingSettings = await this.getCompanySettings();
    
    if (existingSettings) {
      // Update existing settings
      const [updated] = await db
        .update(schema.companySettings)
        .set({
          ...settings,
          updatedAt: new Date()
        })
        .where(eq(schema.companySettings.id, existingSettings.id))
        .returning();
      return updated;
    } else {
      // Create new settings if name is provided
      if (!settings.name) {
        settings.name = "BRIM Equipment Dealership"; // Default value
      }
      
      const [created] = await db
        .insert(schema.companySettings)
        .values({
          ...settings as InsertCompanySettings
        })
        .returning();
      return created;
    }
  }

  // User Notification Preferences methods
  async getUserNotificationPreferences(userId: number): Promise<UserNotificationPreferences | undefined> {
    const [prefs] = await db
      .select()
      .from(schema.userNotificationPreferences)
      .where(eq(schema.userNotificationPreferences.userId, userId));
    return prefs;
  }

  async createUserNotificationPreferences(preferences: InsertUserNotificationPreferences): Promise<UserNotificationPreferences> {
    const [created] = await db
      .insert(schema.userNotificationPreferences)
      .values(preferences)
      .returning();
    return created;
  }

  async updateUserNotificationPreferences(userId: number, preferences: Partial<InsertUserNotificationPreferences>): Promise<UserNotificationPreferences | undefined> {
    const [updated] = await db
      .update(schema.userNotificationPreferences)
      .set({
        ...preferences,
        updatedAt: new Date()
      })
      .where(eq(schema.userNotificationPreferences.userId, userId))
      .returning();
    return updated;
  }

  // Saved table views
  async getSavedTableViews(userId: number, tableType: string): Promise<SavedTableView[]> {
    return await db
      .select()
      .from(schema.savedTableViews)
      .where(and(
        eq(schema.savedTableViews.userId, userId),
        eq(schema.savedTableViews.tableType, tableType)
      ))
      .orderBy(schema.savedTableViews.createdAt);
  }

  async createSavedTableView(data: InsertSavedTableView): Promise<SavedTableView> {
    const [newView] = await db
      .insert(schema.savedTableViews)
      .values(data)
      .returning();
    return newView;
  }

  async updateSavedTableView(id: number, userId: number, data: Partial<InsertSavedTableView>): Promise<SavedTableView | null> {
    const [updatedView] = await db
      .update(schema.savedTableViews)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(schema.savedTableViews.id, id),
        eq(schema.savedTableViews.userId, userId)
      ))
      .returning();

    return updatedView || null;
  }

  async deleteSavedTableView(id: number, userId: number): Promise<boolean> {
    const [deletedView] = await db
      .delete(schema.savedTableViews)
      .where(and(
        eq(schema.savedTableViews.id, id),
        eq(schema.savedTableViews.userId, userId)
      ))
      .returning();

    return !!deletedView;
  }

  // User table states
  async getUserTableState(userId: number, tableType: string): Promise<UserTableState | null> {
    const [state] = await db
      .select()
      .from(schema.userTableStates)
      .where(and(
        eq(schema.userTableStates.userId, userId),
        eq(schema.userTableStates.tableType, tableType)
      ));

    return state || null;
  }

  async saveUserTableState(data: InsertUserTableState): Promise<UserTableState> {
    // Use proper upsert with ON CONFLICT
    try {
      const [upsertedState] = await db
        .insert(schema.userTableStates)
        .values(data)
        .onConflictDoUpdate({
          target: [schema.userTableStates.userId, schema.userTableStates.tableType],
          set: {
            visibleColumns: data.visibleColumns,
            filters: data.filters,
            pagination: data.pagination,
            sorting: data.sorting,
            updatedAt: new Date()
          }
        })
        .returning();
      
      return upsertedState;
    } catch (error) {
      console.error("Error in saveUserTableState:", error);
      // Fallback to manual update if upsert fails
      const [existingState] = await db
        .select()
        .from(schema.userTableStates)
        .where(and(
          eq(schema.userTableStates.userId, data.userId),
          eq(schema.userTableStates.tableType, data.tableType)
        ));

      if (existingState) {
        const [updatedState] = await db
          .update(schema.userTableStates)
          .set({ 
            visibleColumns: data.visibleColumns,
            filters: data.filters,
            pagination: data.pagination,
            sorting: data.sorting,
            updatedAt: new Date() 
          })
          .where(and(
            eq(schema.userTableStates.userId, data.userId),
            eq(schema.userTableStates.tableType, data.tableType)
          ))
          .returning();
        
        return updatedState;
      } else {
        throw error; // Re-throw if it's not a duplicate key error
      }
    }
  }
}

export const storage = new DatabaseStorage();