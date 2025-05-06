import { db } from "./db";
import * as schema from "@shared/schema";

async function seed() {
  console.log("🌱 Seeding database...");

  // Seed salespersons
  console.log("Adding salespersons...");
  const [salesperson1] = await db
    .insert(schema.salespersons)
    .values({
      name: "Tom Cook",
      email: "tom.cook@example.com",
      role: "Sales Manager",
      phone: "555-123-4567",
    })
    .returning();

  const [salesperson2] = await db
    .insert(schema.salespersons)
    .values({
      name: "Jane Smith",
      email: "jane.smith@example.com",
      role: "Sales Representative",
      phone: "555-234-5678",
    })
    .returning();

  // Seed lead sources
  console.log("Adding lead sources...");
  const leadSourcesData = [
    { name: "Website", isActive: true },
    { name: "Facebook", isActive: true },
    { name: "Bobcat", isActive: true },
    { name: "New Holland", isActive: true },
    { name: "Referral", isActive: true },
    { name: "Trade Show", isActive: true },
  ];

  const leadSources = [];
  for (const sourceData of leadSourcesData) {
    const [source] = await db
      .insert(schema.leadSources)
      .values(sourceData)
      .returning();
    leadSources.push(source);
  }

  // Seed people
  console.log("Adding people...");
  const [person1] = await db
    .insert(schema.people)
    .values({
      company: "ABC Farms",
      contactName: "John Doe",
      phone: "555-987-6543",
      email: "john.doe@abcfarms.com",
      type: "Agriculture",
      status: "Active",
      assignedTo: salesperson1.id,
      address: "123 Farm Rd",
      city: "Farmville",
      state: "IA",
      zip: "50001",
      notes: "Large farming operation looking for new equipment",
    })
    .returning();

  const [person2] = await db
    .insert(schema.people)
    .values({
      company: "XYZ Construction",
      contactName: "Alice Johnson",
      phone: "555-567-8901",
      email: "alice@xyzconstruction.com",
      type: "Equipment",
      status: "Active",
      assignedTo: salesperson2.id,
      address: "456 Builder Ave",
      city: "Constructor",
      state: "CO",
      zip: "80001",
      notes: "Interested in heavy equipment for new projects",
    })
    .returning();

  // Seed deals
  console.log("Adding deals...");
  const [deal1] = await db
    .insert(schema.deals)
    .values({
      title: "Tractor Purchase",
      sourceId: leadSources[0].id,
      amount: 75000,
      product: "Model X Tractor",
      stage: "Proposal",
      type: "Agriculture",
      assignedTo: salesperson1.id,
      notes: "Needs financing options",
    })
    .returning();

  const [deal2] = await db
    .insert(schema.deals)
    .values({
      title: "Excavator Rental",
      sourceId: leadSources[3].id,
      amount: 25000,
      product: "Heavy Duty Excavator",
      stage: "Negotiation",
      type: "Equipment",
      assignedTo: salesperson2.id,
      notes: "6-month rental with option to buy",
    })
    .returning();

  // Create deal-person relationships
  console.log("Adding deal-person relationships...");
  await db
    .insert(schema.dealPeople)
    .values({
      dealId: deal1.id,
      personId: person1.id,
      isPrimary: true,
    });

  await db
    .insert(schema.dealPeople)
    .values({
      dealId: deal2.id,
      personId: person2.id,
      isPrimary: true,
    });

  // Seed tasks
  console.log("Adding tasks...");
  await db
    .insert(schema.tasks)
    .values({
      title: "Follow up call",
      description: "Call about financing options",
      dueDate: new Date(Date.now() + 86400000), // Tomorrow
      completed: false,
      dealId: deal1.id,
      personId: person1.id,
      assignedTo: salesperson1.id,
    });

  await db
    .insert(schema.tasks)
    .values({
      title: "Send contract",
      description: "Prepare and send rental agreement",
      dueDate: new Date(Date.now() + 172800000), // Day after tomorrow
      completed: false,
      dealId: deal2.id,
      personId: person2.id,
      assignedTo: salesperson2.id,
    });

  console.log("✅ Database seeded successfully!");
}

// Run the seed function
seed()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(async () => {
    // Close the database connection
    await db.$client?.end();
    process.exit(0);
  });