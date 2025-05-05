import { 
  Salesperson, InsertSalesperson, 
  Person, InsertPerson,
  LeadSource, InsertLeadSource,
  Deal, InsertDeal,
  DealPerson, InsertDealPerson,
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
}

// Memory Storage implementation
export class MemStorage implements IStorage {
  private salespersons: Map<number, Salesperson>;
  private people: Map<number, Person>;
  private leadSources: Map<number, LeadSource>;
  private deals: Map<number, Deal>;
  private dealPeople: Map<number, DealPerson>;
  private tasks: Map<number, Task>;
  
  private salespersonId: number;
  private personId: number;
  private leadSourceId: number;
  private dealId: number;
  private dealPersonId: number;
  private taskId: number;
  
  constructor() {
    this.salespersons = new Map();
    this.people = new Map();
    this.leadSources = new Map();
    this.deals = new Map();
    this.dealPeople = new Map();
    this.tasks = new Map();
    
    this.salespersonId = 1;
    this.personId = 1;
    this.leadSourceId = 1;
    this.dealId = 1;
    this.dealPersonId = 1;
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
    const newSalesperson: Salesperson = { 
      ...salesperson, 
      id,
      phone: salesperson.phone || null,
      avatarUrl: salesperson.avatarUrl || null
    };
    this.salespersons.set(id, newSalesperson);
    return newSalesperson;
  }
  
  async updateSalesperson(id: number, salesperson: Partial<InsertSalesperson>): Promise<Salesperson | undefined> {
    const existingSalesperson = this.salespersons.get(id);
    if (!existingSalesperson) return undefined;
    
    const updatedSalesperson: Salesperson = { ...existingSalesperson, ...salesperson };
    this.salespersons.set(id, updatedSalesperson);
    return updatedSalesperson;
  }
  
  async deleteSalesperson(id: number): Promise<boolean> {
    return this.salespersons.delete(id);
  }
  
  // People methods
  async getPeople(): Promise<Person[]> {
    return Array.from(this.people.values());
  }
  
  async getPerson(id: number): Promise<Person | undefined> {
    return this.people.get(id);
  }
  
  async createPerson(person: InsertPerson): Promise<Person> {
    const id = this.personId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    const newPerson: Person = { 
      ...person, 
      id, 
      createdAt, 
      updatedAt,
      email: person.email || null,
      phone: person.phone || null,
      notes: person.notes || null,
      address: person.address || null,
      city: person.city || null,
      state: person.state || null,
      zip: person.zip || null,
      type: person.type || null,
      assignedTo: person.assignedTo !== undefined ? person.assignedTo : null,
      status: person.status || "Active"
    };
    this.people.set(id, newPerson);
    return newPerson;
  }
  
  async updatePerson(id: number, person: Partial<InsertPerson>): Promise<Person | undefined> {
    const existingPerson = this.people.get(id);
    if (!existingPerson) return undefined;
    
    const updatedPerson: Person = { 
      ...existingPerson, 
      ...person,
      updatedAt: new Date() 
    };
    
    this.people.set(id, updatedPerson);
    return updatedPerson;
  }
  
  async deletePerson(id: number): Promise<boolean> {
    return this.people.delete(id);
  }
  
  async getPeopleByAssignee(assignedTo: number): Promise<Person[]> {
    return Array.from(this.people.values()).filter(person => person.assignedTo === assignedTo);
  }
  
  // Lead Source methods
  async getLeadSources(): Promise<LeadSource[]> {
    return Array.from(this.leadSources.values());
  }
  
  async getLeadSource(id: number): Promise<LeadSource | undefined> {
    return this.leadSources.get(id);
  }
  
  async createLeadSource(source: InsertLeadSource): Promise<LeadSource> {
    const id = this.leadSourceId++;
    const createdAt = new Date();
    const newSource: LeadSource = { 
      ...source, 
      id, 
      createdAt,
      isActive: source.isActive !== undefined ? source.isActive : true 
    };
    this.leadSources.set(id, newSource);
    return newSource;
  }
  
  async updateLeadSource(id: number, source: Partial<InsertLeadSource>): Promise<LeadSource | undefined> {
    const existingSource = this.leadSources.get(id);
    if (!existingSource) return undefined;
    
    const updatedSource = { ...existingSource, ...source };
    this.leadSources.set(id, updatedSource);
    return updatedSource;
  }
  
  async deleteLeadSource(id: number): Promise<boolean> {
    return this.leadSources.delete(id);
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
    const newDeal: Deal = { 
      ...deal, 
      id, 
      createdAt, 
      updatedAt, 
      closedAt: null,
      type: deal.type || null,
      notes: deal.notes || null,
      assignedTo: deal.assignedTo !== undefined ? deal.assignedTo : null,
      amount: deal.amount !== undefined ? deal.amount : null,
      stage: deal.stage || "Lead"
    };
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
    
    const updatedDeal: Deal = { 
      ...existingDeal, 
      ...deal,
      updatedAt: new Date(),
      closedAt
    };
    
    this.deals.set(id, updatedDeal);
    return updatedDeal;
  }
  
  async deleteDeal(id: number): Promise<boolean> {
    // Delete all associated dealPeople records first
    const dealPeopleEntries = Array.from(this.dealPeople.values())
      .filter(dp => dp.dealId === id);
    
    for (const dp of dealPeopleEntries) {
      this.dealPeople.delete(dp.id);
    }
    
    return this.deals.delete(id);
  }
  
  async getDealsByAssignee(assignedTo: number): Promise<Deal[]> {
    return Array.from(this.deals.values()).filter(deal => deal.assignedTo === assignedTo);
  }
  
  async getDealsByStage(stage: string): Promise<Deal[]> {
    return Array.from(this.deals.values()).filter(deal => deal.stage === stage);
  }
  
  // Deal-Person methods
  async getDealPeople(dealId: number): Promise<DealPerson[]> {
    return Array.from(this.dealPeople.values()).filter(dp => dp.dealId === dealId);
  }
  
  async getDealPeopleWithDetails(dealId: number): Promise<Array<DealPerson & { person: Person }>> {
    const dealPeople = await this.getDealPeople(dealId);
    return dealPeople.map(dp => {
      const person = this.people.get(dp.personId);
      return { ...dp, person: person! };
    });
  }
  
  async addPersonToDeal(dealPerson: InsertDealPerson): Promise<DealPerson> {
    const id = this.dealPersonId++;
    const createdAt = new Date();
    const newDealPerson: DealPerson = { 
      ...dealPerson, 
      id, 
      createdAt,
      isPrimary: dealPerson.isPrimary !== undefined ? dealPerson.isPrimary : false
    };
    
    // If this is the first person for this deal, make them primary
    const existingDealPeople = await this.getDealPeople(dealPerson.dealId);
    if (existingDealPeople.length === 0) {
      newDealPerson.isPrimary = true;
    }
    
    this.dealPeople.set(id, newDealPerson);
    return newDealPerson;
  }
  
  async removePersonFromDeal(dealId: number, personId: number): Promise<boolean> {
    const dealPersonEntry = Array.from(this.dealPeople.values())
      .find(dp => dp.dealId === dealId && dp.personId === personId);
    
    if (!dealPersonEntry) return false;
    
    const wasRemoved = this.dealPeople.delete(dealPersonEntry.id);
    
    // If the removed person was primary, assign another person as primary if available
    if (wasRemoved && dealPersonEntry.isPrimary) {
      const remainingDealPeople = await this.getDealPeople(dealId);
      if (remainingDealPeople.length > 0) {
        const firstPerson = remainingDealPeople[0];
        firstPerson.isPrimary = true;
        this.dealPeople.set(firstPerson.id, firstPerson);
      }
    }
    
    return wasRemoved;
  }
  
  async setPersonAsPrimary(dealId: number, personId: number): Promise<boolean> {
    // Find the current entry for this person-deal combination
    const dealPeopleEntries = Array.from(this.dealPeople.values())
      .filter(dp => dp.dealId === dealId);
    
    const targetEntry = dealPeopleEntries.find(dp => dp.personId === personId);
    if (!targetEntry) return false;
    
    // Remove primary from all other entries
    for (const dp of dealPeopleEntries) {
      if (dp.personId !== personId && dp.isPrimary) {
        dp.isPrimary = false;
        this.dealPeople.set(dp.id, dp);
      }
    }
    
    // Set the target as primary
    targetEntry.isPrimary = true;
    this.dealPeople.set(targetEntry.id, targetEntry);
    
    return true;
  }
  
  async getPersonDeals(personId: number): Promise<Deal[]> {
    const personDealIds = Array.from(this.dealPeople.values())
      .filter(dp => dp.personId === personId)
      .map(dp => dp.dealId);
    
    return Array.from(this.deals.values())
      .filter(deal => personDealIds.includes(deal.id));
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
    const newTask: Task = { 
      ...task, 
      id, 
      createdAt,
      dealId: task.dealId !== undefined ? task.dealId : null,
      personId: task.personId !== undefined ? task.personId : null,
      assignedTo: task.assignedTo !== undefined ? task.assignedTo : null,
      description: task.description || null,
      dueDate: task.dueDate || null,
      completed: task.completed !== undefined ? task.completed : false
    };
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
  
  async getTasksByPerson(personId: number): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.personId === personId);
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
    
    // Create lead sources
    const sources = ["Website", "Facebook", "Bobcat", "New Holland"];
    sources.forEach(name => {
      const source: LeadSource = {
        id: this.leadSourceId++,
        name,
        isActive: true,
        createdAt: new Date()
      };
      this.leadSources.set(source.id, source);
    });
    
    // Create some people (renamed from leads)
    const person1: Person = {
      id: this.personId++,
      company: "Johnson Farms",
      contactName: "Bob Johnson",
      email: "bob@johnsonfarms.com",
      phone: "555-111-2222",
      notes: "Interested in heavy machinery",
      address: "123 Farm Road",
      city: "Farmville",
      state: "IA",
      zip: "50123",
      type: "Agriculture",
      status: "Active",
      assignedTo: salesperson1.id,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: new Date()
    };
    
    const person2: Person = {
      id: this.personId++,
      company: "Oakridge Construction",
      contactName: "Alice Winters",
      email: "alice@oakridgeconstruction.com",
      phone: "555-333-4444",
      notes: "Looking for excavation equipment",
      address: "456 Builder Lane",
      city: "Constructionville",
      state: "TX",
      zip: "75001",
      type: "Equipment",
      status: "Active",
      assignedTo: salesperson2.id,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: new Date()
    };
    
    this.people.set(person1.id, person1);
    this.people.set(person2.id, person2);
    
    // Create some deals
    const deal1: Deal = {
      id: this.dealId++,
      title: "Cat 345 Excavator",
      sourceId: 1, // Website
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
      sourceId: 2, // Facebook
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
    
    // Create deal-person relationships
    const dealPerson1: DealPerson = {
      id: this.dealPersonId++,
      dealId: deal1.id,
      personId: person1.id,
      isPrimary: true,
      createdAt: new Date()
    };
    
    const dealPerson2: DealPerson = {
      id: this.dealPersonId++,
      dealId: deal2.id,
      personId: person2.id,
      isPrimary: true,
      createdAt: new Date()
    };
    
    this.dealPeople.set(dealPerson1.id, dealPerson1);
    this.dealPeople.set(dealPerson2.id, dealPerson2);
    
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
      personId: person1.id,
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
      personId: person2.id,
      assignedTo: salesperson2.id,
      createdAt: new Date()
    };
    
    this.tasks.set(task1.id, task1);
    this.tasks.set(task2.id, task2);
  }
}

export const storage = new MemStorage();
