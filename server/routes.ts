import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertLeadSchema, 
  insertDealSchema, 
  insertTaskSchema, 
  insertSalespersonSchema 
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Salesperson routes
  app.get("/api/salespersons", async (req, res) => {
    const salespersons = await storage.getSalespersons();
    res.json(salespersons);
  });
  
  app.get("/api/salespersons/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const salesperson = await storage.getSalesperson(id);
    
    if (!salesperson) {
      return res.status(404).json({ message: "Salesperson not found" });
    }
    
    res.json(salesperson);
  });
  
  app.post("/api/salespersons", async (req, res) => {
    try {
      const data = insertSalespersonSchema.parse(req.body);
      const salesperson = await storage.createSalesperson(data);
      res.status(201).json(salesperson);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid salesperson data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create salesperson" });
    }
  });
  
  app.put("/api/salespersons/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertSalespersonSchema.partial().parse(req.body);
      const salesperson = await storage.updateSalesperson(id, data);
      
      if (!salesperson) {
        return res.status(404).json({ message: "Salesperson not found" });
      }
      
      res.json(salesperson);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid salesperson data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update salesperson" });
    }
  });
  
  app.delete("/api/salespersons/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteSalesperson(id);
    
    if (!success) {
      return res.status(404).json({ message: "Salesperson not found" });
    }
    
    res.status(204).end();
  });
  
  // Lead routes
  app.get("/api/leads", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    
    let leads;
    if (assignedTo) {
      leads = await storage.getLeadsByAssignee(assignedTo);
    } else {
      leads = await storage.getLeads();
    }
    
    res.json(leads);
  });
  
  app.get("/api/leads/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const lead = await storage.getLead(id);
    
    if (!lead) {
      return res.status(404).json({ message: "Lead not found" });
    }
    
    res.json(lead);
  });
  
  app.post("/api/leads", async (req, res) => {
    try {
      const data = insertLeadSchema.parse(req.body);
      const lead = await storage.createLead(data);
      res.status(201).json(lead);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid lead data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create lead" });
    }
  });
  
  app.put("/api/leads/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertLeadSchema.partial().parse(req.body);
      const lead = await storage.updateLead(id, data);
      
      if (!lead) {
        return res.status(404).json({ message: "Lead not found" });
      }
      
      res.json(lead);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid lead data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update lead" });
    }
  });
  
  app.delete("/api/leads/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const success = await storage.deleteLead(id);
    
    if (!success) {
      return res.status(404).json({ message: "Lead not found" });
    }
    
    res.status(204).end();
  });
  
  // Deal routes
  app.get("/api/deals", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    const leadId = req.query.leadId ? parseInt(req.query.leadId as string) : undefined;
    const stage = req.query.stage as string | undefined;
    
    let deals;
    if (assignedTo) {
      deals = await storage.getDealsByAssignee(assignedTo);
    } else if (leadId) {
      deals = await storage.getDealsByLead(leadId);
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
  
  app.post("/api/deals", async (req, res) => {
    try {
      const data = insertDealSchema.parse(req.body);
      const deal = await storage.createDeal(data);
      res.status(201).json(deal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create deal" });
    }
  });
  
  app.put("/api/deals/:id", async (req, res) => {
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
  
  // Task routes
  app.get("/api/tasks", async (req, res) => {
    const assignedTo = req.query.assignedTo ? parseInt(req.query.assignedTo as string) : undefined;
    const dealId = req.query.dealId ? parseInt(req.query.dealId as string) : undefined;
    const leadId = req.query.leadId ? parseInt(req.query.leadId as string) : undefined;
    const upcoming = req.query.upcoming ? parseInt(req.query.upcoming as string) : undefined;
    
    let tasks;
    if (assignedTo) {
      tasks = await storage.getTasksByAssignee(assignedTo);
    } else if (dealId) {
      tasks = await storage.getTasksByDeal(dealId);
    } else if (leadId) {
      tasks = await storage.getTasksByLead(leadId);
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
  
  // Dashboard stats
  app.get("/api/stats/dashboard", async (req, res) => {
    const leads = await storage.getLeads();
    const deals = await storage.getDeals();
    const tasks = await storage.getTasks();
    
    const totalLeads = leads.length;
    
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
    const dealsByStage = {};
    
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

  const httpServer = createServer(app);
  return httpServer;
}
