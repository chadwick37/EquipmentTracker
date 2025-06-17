import { sendEmail } from "./email";
import { storage } from "./storage";
import type { User, Person, Deal } from "@shared/schema";

interface LeadAssignmentNotificationData {
  assignedUser: User;
  person: Person;
  deal?: Deal;
  assignedBy: User;
  companyName: string;
  baseUrl: string;
}

/**
 * Send lead assignment notification email
 */
export async function sendLeadAssignmentNotification(data: LeadAssignmentNotificationData): Promise<boolean> {
  try {
    // Check if user has lead assignment notifications enabled
    const preferences = await storage.getUserNotificationPreferences(data.assignedUser.id);
    
    // If no preferences exist, create default ones (all enabled)
    if (!preferences) {
      await storage.createUserNotificationPreferences({
        userId: data.assignedUser.id,
        emailNotifications: true,
        leadAssignments: true,
        dealUpdates: true,
        taskReminders: true,
      });
    }
    
    // Check if lead assignment notifications are enabled
    const shouldSendEmail = preferences?.emailNotifications && preferences?.leadAssignments;
    if (!shouldSendEmail) {
      console.log(`Lead assignment notification skipped for user ${data.assignedUser.id} - notifications disabled`);
      return false;
    }

    const personUrl = `${data.baseUrl}/people/${data.person.id}`;
    const dealUrl = data.deal ? `${data.baseUrl}/deals/${data.deal.id}` : null;

    const emailSubject = `New Lead Assigned: ${data.person.contactName} from ${data.person.company}`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #2094f3; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">New Lead Assignment</h1>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; border: 1px solid #e9ecef; border-top: none;">
          <p style="font-size: 16px; margin-bottom: 20px;">
            Hello ${data.assignedUser.firstName},
          </p>
          
          <p style="font-size: 16px; margin-bottom: 20px;">
            You have been assigned a new lead by ${data.assignedBy.firstName} ${data.assignedBy.lastName}.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2094f3;">
            <h2 style="margin-top: 0; color: #1e293b; font-size: 18px;">Lead Details</h2>
            <p style="margin: 8px 0;"><strong>Contact:</strong> ${data.person.contactName}</p>
            <p style="margin: 8px 0;"><strong>Company:</strong> ${data.person.company || 'N/A'}</p>
            ${data.person.email ? `<p style="margin: 8px 0;"><strong>Email:</strong> ${data.person.email}</p>` : ''}
            ${data.person.phone ? `<p style="margin: 8px 0;"><strong>Phone:</strong> ${data.person.phone}</p>` : ''}
            ${data.person.type ? `<p style="margin: 8px 0;"><strong>Type:</strong> ${data.person.type}</p>` : ''}
            ${data.person.status ? `<p style="margin: 8px 0;"><strong>Status:</strong> ${data.person.status}</p>` : ''}
          </div>
          
          ${data.deal ? `
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #10b981;">
            <h2 style="margin-top: 0; color: #1e293b; font-size: 18px;">Associated Deal</h2>
            <p style="margin: 8px 0;"><strong>Title:</strong> ${data.deal.title}</p>
            <p style="margin: 8px 0;"><strong>Stage:</strong> ${data.deal.stage}</p>
            ${data.deal.amount ? `<p style="margin: 8px 0;"><strong>Amount:</strong> $${data.deal.amount.toLocaleString()}</p>` : ''}
            ${data.deal.product ? `<p style="margin: 8px 0;"><strong>Product:</strong> ${data.deal.product}</p>` : ''}
          </div>
          ` : ''}
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${personUrl}" 
               style="display: inline-block; background-color: #2094f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-right: 10px;">
              View Lead Details
            </a>
            ${dealUrl ? `
            <a href="${dealUrl}" 
               style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              View Deal
            </a>
            ` : ''}
          </div>
          
          <div style="border-top: 1px solid #e9ecef; padding-top: 20px; margin-top: 20px; color: #6b7280; font-size: 14px;">
            <p style="margin: 0;">
              This notification was sent because you have lead assignment notifications enabled in your 
              <a href="${data.baseUrl}/settings?tab=notifications" style="color: #2094f3;">notification preferences</a>.
            </p>
            <p style="margin: 10px 0 0 0;">
              Best regards,<br>
              The ${data.companyName} Team
            </p>
          </div>
        </div>
      </div>
    `;

    const emailText = `
New Lead Assignment

Hello ${data.assignedUser.firstName},

You have been assigned a new lead by ${data.assignedBy.firstName} ${data.assignedBy.lastName}.

Lead Details:
- Contact: ${data.person.contactName}
- Company: ${data.person.company || 'N/A'}
${data.person.email ? `- Email: ${data.person.email}` : ''}
${data.person.phone ? `- Phone: ${data.person.phone}` : ''}
${data.person.type ? `- Type: ${data.person.type}` : ''}
${data.person.status ? `- Status: ${data.person.status}` : ''}

${data.deal ? `
Associated Deal:
- Title: ${data.deal.title}
- Stage: ${data.deal.stage}
${data.deal.amount ? `- Amount: $${data.deal.amount.toLocaleString()}` : ''}
${data.deal.product ? `- Product: ${data.deal.product}` : ''}
` : ''}

View Lead: ${personUrl}
${dealUrl ? `View Deal: ${dealUrl}` : ''}

This notification was sent because you have lead assignment notifications enabled in your notification preferences: ${data.baseUrl}/settings?tab=notifications

Best regards,
The ${data.companyName} Team
    `;

    return await sendEmail({
      to: data.assignedUser.email,
      subject: emailSubject,
      text: emailText,
      html: emailHtml,
    });

  } catch (error) {
    console.error('Error sending lead assignment notification:', error);
    return false;
  }
}

/**
 * Helper function to get base URL for the application
 */
export function getBaseUrl(req?: any): string {
  // In production, this should be the actual domain
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  const host = req?.get('host') || 'localhost:5000';
  return `${protocol}://${host}`;
}