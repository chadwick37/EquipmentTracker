import { 
  Salesperson, InsertSalesperson, 
  Lead, InsertLead, 
  Deal, InsertDeal, 
  Task, InsertTask 
} from "@shared/schema";

// Storage interface
export interface IStorage {
  // Salesperson methods
  getSalespersons(): Promise<Salesperson[]>;
  getSalesperson(id: number): Promise<Salesperson | undefined>;
  createSalesperson(salesperson: InsertSalesperson): Promise<Salesperson>;
  updateSalesperson(id: number, salesperson: Partial<InsertSalesperson>): Promise<Salesperson | undefined>;
  deleteSalesperson(id: number): Promise<boolean>;
  
  // Lead methods
  getLeads(): Promise<Lead[]>;
  getLead(id: number): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined>;
  deleteLead(id: number): Promise<boolean>;
  getLeadsByAssignee(assignedTo: number): Promise<Lead[]>;
  
  // Deal methods
  getDeals(): Promise<Deal[]>;
  getDeal(id: number): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: number, deal: Partial<InsertDeal>): Promise<Deal | undefined>;
  deleteDeal(id: number): Promise<boolean>;
  getDealsByAssignee(assignedTo: number): Promise<Deal[]>;
  getDealsByLead(leadId: number): Promise<Deal[]>;
  getDealsByStage(stage: string): Promise<Deal[]>;
  
  // Task methods
  getTasks(): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<boolean>;
  getTasksByAssignee(assignedTo: number): Promise<Task[]>;
  getTasksByDeal(dealId: number): Promise<Task[]>;
  getTasksByLead(leadId: number): Promise<Task[]>;
  getUpcomingTasks(days: number): Promise<Task[]>;
}

// Memory Storage implementation
export class MemStorage implements IStorage {
  private salespersons: Map<number, Salesperson>;
  private leads: Map<number, Lead>;
  private deals: Map<number, Deal>;
  private tasks: Map<number, Task>;
  
  private salespersonId: number;
  private leadId: number;
  private dealId: number;
  private taskId: number;
  
  constructor() {
    this.salespersons = new Map();
    this.leads = new Map();
    this.deals = new Map();
    this.tasks = new Map();
    
    this.salespersonId = 1;
    this.leadId = 1;
    this.dealId = 1;
    this.taskId = 1;
    
    // Seed with some initial data
    this.seedData();
  }
  
  // Salesperson methods
  async getSalespersons(): Promise<Salesperson[]> {
    return Array.from(this.salespersons.values());
  }
  
  async getSalesperson(id: number): Promise<Salesperson | undefined> {
    return this.salespersons.get(id);
  }
  
  async createSalesperson(salesperson: InsertSalesperson): Promise<Salesperson> {
    const id = this.salespersonId++;
    const newSalesperson = { ...salesperson, id };
    this.salespersons.set(id, newSalesperson);
    return newSalesperson;
  }
  
  async updateSalesperson(id: number, salesperson: Partial<InsertSalesperson>): Promise<Salesperson | undefined> {
    const existingSalesperson = this.salespersons.get(id);
    if (!existingSalesperson) return undefined;
    
    const updatedSalesperson = { ...existingSalesperson, ...salesperson };
    this.salespersons.set(id, updatedSalesperson);
    return updatedSalesperson;
  }
  
  async deleteSalesperson(id: number): Promise<boolean> {
    return this.salespersons.delete(id);
  }
  
  // Lead methods
  async getLeads(): Promise<Lead[]> {
    return Array.from(this.leads.values());
  }
  
  async getLead(id: number): Promise<Lead | undefined> {
    return this.leads.get(id);
  }
  
  async createLead(lead: InsertLead): Promise<Lead> {
    const id = this.leadId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    const newLead = { ...lead, id, createdAt, updatedAt };
    this.leads.set(id, newLead);
    return newLead;
  }
  
  async updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined> {
    const existingLead = this.leads.get(id);
    if (!existingLead) return undefined;
    
    const updatedLead = { 
      ...existingLead, 
      ...lead,
      updatedAt: new Date() 
    };
    
    this.leads.set(id, updatedLead);
    return updatedLead;
  }
  
  async deleteLead(id: number): Promise<boolean> {
    return this.leads.delete(id);
  }
  
  async getLeadsByAssignee(assignedTo: number): Promise<Lead[]> {
    return Array.from(this.leads.values()).filter(lead => lead.assignedTo === assignedTo);
  }
  
  // Deal methods
  async getDeals(): Promise<Deal[]> {
    return Array.from(this.deals.values());
  }
  
  async getDeal(id: number): Promise<Deal | undefined> {
    return this.deals.get(id);
  }
  
  async createDeal(deal: InsertDeal): Promise<Deal> {
    const id = this.dealId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    const newDeal = { ...deal, id, createdAt, updatedAt, closedAt: null };
    this.deals.set(id, newDeal);
    return newDeal;
  }
  
  async updateDeal(id: number, deal: Partial<InsertDeal>): Promise<Deal | undefined> {
    const existingDeal = this.deals.get(id);
    if (!existingDeal) return undefined;
    
    // If the stage is changing to Won or Lost, set the closedAt date
    let closedAt = existingDeal.closedAt;
    if (deal.stage === 'Won' || deal.stage === 'Lost') {
      if (existingDeal.stage !== 'Won' && existingDeal.stage !== 'Lost') {
        closedAt = new Date();
      }
    }
    
    const updatedDeal = { 
      ...existingDeal, 
      ...deal,
      updatedAt: new Date(),
      closedAt
    };
    
    this.deals.set(id, updatedDeal);
    return updatedDeal;
  }
  
  async deleteDeal(id: number): Promise<boolean> {
    return this.deals.delete(id);
  }
  
  async getDealsByAssignee(assignedTo: number): Promise<Deal[]> {
    return Array.from(this.deals.values()).filter(deal => deal.assignedTo === assignedTo);
  }
  
  async getDealsByLead(leadId: number): Promise<Deal[]> {
    return Array.from(this.deals.values()).filter(deal => deal.leadId === leadId);
  }
  
  async getDealsByStage(stage: string): Promise<Deal[]> {
    return Array.from(this.deals.values()).filter(deal => deal.stage === stage);
  }
  
  // Task methods
  async getTasks(): Promise<Task[]> {
    return Array.from(this.tasks.values());
  }
  
  async getTask(id: number): Promise<Task | undefined> {
    return this.tasks.get(id);
  }
  
  async createTask(task: InsertTask): Promise<Task> {
    const id = this.taskId++;
    const createdAt = new Date();
    const newTask = { ...task, id, createdAt };
    this.tasks.set(id, newTask);
    return newTask;
  }
  
  async updateTask(id: number, task: Partial<InsertTask>): Promise<Task | undefined> {
    const existingTask = this.tasks.get(id);
    if (!existingTask) return undefined;
    
    const updatedTask = { ...existingTask, ...task };
    this.tasks.set(id, updatedTask);
    return updatedTask;
  }
  
  async deleteTask(id: number): Promise<boolean> {
    return this.tasks.delete(id);
  }
  
  async getTasksByAssignee(assignedTo: number): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.assignedTo === assignedTo);
  }
  
  async getTasksByDeal(dealId: number): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.dealId === dealId);
  }
  
  async getTasksByLead(leadId: number): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.leadId === leadId);
  }
  
  async getUpcomingTasks(days: number): Promise<Task[]> {
    const currentDate = new Date();
    const endDate = new Date();
    endDate.setDate(currentDate.getDate() + days);
    
    return Array.from(this.tasks.values()).filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate >= currentDate && dueDate <= endDate && !task.completed;
    });
  }

  // Helper method to seed initial data
  private seedData() {
    // Seed salespersons
    const salesperson1: Salesperson = {
      id: this.salespersonId++,
      name: "Tom Cook",
      email: "tom.cook@brimcrm.com",
      role: "Sales Manager",
      phone: "555-123-4567",
      avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
    };
    
    const salesperson2: Salesperson = {
      id: this.salespersonId++,
      name: "Sarah Smith",
      email: "sarah.smith@brimcrm.com",
      role: "Sales Representative",
      phone: "555-987-6543",
      avatarUrl: null
    };
    
    this.salespersons.set(salesperson1.id, salesperson1);
    this.salespersons.set(salesperson2.id, salesperson2);
    
    // Create some leads
    const lead1: Lead = {
      id: this.leadId++,
      company: "Johnson Farms",
      contactName: "Bob Johnson",
      email: "bob@johnsonfarms.com",
      phone: "555-111-2222",
      source: "Trade Show",
      notes: "Interested in heavy machinery",
      address: "123 Farm Road",
      city: "Farmville",
      state: "IA",
      zip: "50123",
      type: "Agriculture",
      status: "Qualified",
      assignedTo: salesperson1.id,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: new Date()
    };
    
    const lead2: Lead = {
      id: this.leadId++,
      company: "Oakridge Construction",
      contactName: "Alice Winters",
      email: "alice@oakridgeconstruction.com",
      phone: "555-333-4444",
      source: "Website",
      notes: "Looking for excavation equipment",
      address: "456 Builder Lane",
      city: "Constructionville",
      state: "TX",
      zip: "75001",
      type: "Equipment",
      status: "New",
      assignedTo: salesperson2.id,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: new Date()
    };
    
    this.leads.set(lead1.id, lead1);
    this.leads.set(lead2.id, lead2);
    
    // Create some deals
    const deal1: Deal = {
      id: this.dealId++,
      title: "Cat 345 Excavator",
      leadId: lead1.id,
      amount: 85000,
      product: "Cat 345 Excavator",
      stage: "Lead",
      type: "Equipment",
      notes: "Need to send brochure",
      assignedTo: salesperson1.id,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
      closedAt: null
    };
    
    const deal2: Deal = {
      id: this.dealId++,
      title: "Komatsu PC210 Excavator",
      leadId: lead2.id,
      amount: 78000,
      product: "Komatsu PC210 Excavator",
      stage: "Contacted",
      type: "Equipment",
      notes: "Initial call made, send quote",
      assignedTo: salesperson2.id,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
      closedAt: null
    };
    
    this.deals.set(deal1.id, deal1);
    this.deals.set(deal2.id, deal2);
    
    // Create some tasks
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const task1: Task = {
      id: this.taskId++,
      title: "Call Johnson Farms about demo",
      description: "Discuss Cat 345 Excavator demonstration details",
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      completed: false,
      dealId: deal1.id,
      leadId: lead1.id,
      assignedTo: salesperson1.id,
      createdAt: new Date()
    };
    
    const task2: Task = {
      id: this.taskId++,
      title: "Send quote to Oakridge Construction",
      description: "Prepare the quote for the Komatsu PC210 Excavator",
      dueDate: tomorrow,
      completed: false,
      dealId: deal2.id,
      leadId: lead2.id,
      assignedTo: salesperson2.id,
      createdAt: new Date()
    };
    
    this.tasks.set(task1.id, task1);
    this.tasks.set(task2.id, task2);
  }
}

export const storage = new MemStorage();
