import { sendLeadAssignmentNotification } from './notifications';
import { storage } from './storage';

// Test script to verify notification system
async function testNotification() {
  try {
    console.log("Testing lead assignment notification...");
    
    // Get test users
    const assignedUser = await storage.getUser(3); // Chad Baron
    const assignedBy = await storage.getUser(1);   // Admin user
    const companySettings = await storage.getCompanySettings();
    
    // Get a real person from the database
    const person = await storage.getPerson(19); // John Doe
    
    // Get a real deal
    const deal = await storage.getDeal(3); // C327
    
    if (!assignedUser || !assignedBy || !person || !deal) {
      console.error("Missing required data for test");
      return;
    }
    
    console.log("Sending test notification to:", assignedUser.email);
    console.log("Assignment by:", assignedBy.firstName, assignedBy.lastName);
    console.log("Person:", person.contactName);
    console.log("Deal:", deal.title);
    
    const result = await sendLeadAssignmentNotification({
      assignedUser,
      person,
      deal,
      assignedBy,
      companyName: companySettings?.name || 'BRIM Equipment',
      baseUrl: 'http://localhost:5000',
    });
    
    console.log("Notification result:", result);
    
  } catch (error) {
    console.error("Test notification failed:", error);
  }
}

// Run the test
testNotification();