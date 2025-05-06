import { db } from "./db";
import * as schema from "@shared/schema";
import { hashPassword } from "./auth";
import { eq } from "drizzle-orm";

async function seedUsers() {
  console.log("🌱 Seeding default users...");

  // First try to get the existing salespersons
  const salespersons = await db.select().from(schema.salespersons);
  
  if (salespersons.length === 0) {
    console.log("No salespersons found. Please run the main seed script first.");
    return;
  }

  const salesperson1 = salespersons[0];
  const salesperson2 = salespersons.length > 1 ? salespersons[1] : salespersons[0];

  console.log(`Using salesperson: ${salesperson1.name} for manager user`);
  console.log(`Using salesperson: ${salesperson2.name} for salesperson user`);

  // Create default users
  const hashedPassword = await hashPassword("password123");

  // Check if admin user exists
  const adminUsers = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "admin@brimcrm.com"));

  if (adminUsers.length === 0) {
    // Create manager user
    try {
      const [managerUser] = await db
        .insert(schema.users)
        .values({
          email: "admin@brimcrm.com",
          passwordHash: hashedPassword,
          firstName: "Admin",
          lastName: "User",
          role: "manager",
          active: true,
          salespersonId: salesperson1.id,
        })
        .returning();
      console.log("Created manager user:", managerUser.email);
    } catch (error) {
      console.error("Error creating manager user:", error);
    }
  } else {
    console.log("Manager user already exists");
  }

  // Check if sales user exists
  const salesUsers = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "sales@brimcrm.com"));

  if (salesUsers.length === 0) {
    // Create salesperson user
    try {
      const [salespersonUser] = await db
        .insert(schema.users)
        .values({
          email: "sales@brimcrm.com",
          passwordHash: hashedPassword,
          firstName: "Sales",
          lastName: "User",
          role: "salesperson",
          active: true,
          salespersonId: salesperson2.id,
        })
        .returning();
      console.log("Created salesperson user:", salespersonUser.email);
    } catch (error) {
      console.error("Error creating salesperson user:", error);
    }
  } else {
    console.log("Salesperson user already exists");
  }

  console.log("✅ Default users seeded successfully!");
  console.log("🔑 Default login credentials:");
  console.log("   Manager: admin@brimcrm.com / password123");
  console.log("   Salesperson: sales@brimcrm.com / password123");
}

// Run the seed function
seedUsers()
  .catch((error) => {
    console.error("Error seeding users:", error);
    process.exit(1);
  })
  .finally(async () => {
    // Close the database connection
    await db.$client?.end();
    process.exit(0);
  });