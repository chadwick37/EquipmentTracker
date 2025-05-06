import { MailService } from '@sendgrid/mail';

// Create a mail service
const mailService = new MailService();

// Initialize SendGrid with API key if available
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

/**
 * Send an email using SendGrid
 */
export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('SENDGRID_API_KEY is not set. Email delivery is disabled.');
    return false;
  }

  // The from email MUST be verified in SendGrid
  // Using our verified sender email for this application
  const from = 'notifications@brimtractorcrm.com';
  const { to, subject, text, html } = params;

  try {
    console.log(`Attempting to send email to ${to} with subject: ${subject}`);
    
    // Format the email data according to SendGrid requirements
    await mailService.send({
      to,
      from,
      subject,
      text: text || ' ', // SendGrid requires at least empty string
      html: html || ' '  // SendGrid requires at least empty string
    });
    
    console.log('Email sent successfully');
    return true;
  } catch (error: any) {
    console.error('Error sending email:', error);
    
    // Enhanced error logging for SendGrid errors
    if (error.response) {
      console.error('SendGrid error details:', {
        status: error.code,
        body: error.response?.body
      });
    }
    
    return false;
  }
}

/**
 * Send an invitation email
 */
export async function sendInvitationEmail({
  to,
  inviterName,
  inviteUrl,
  role
}: {
  to: string;
  inviterName: string;
  inviteUrl: string;
  role: string;
}): Promise<boolean> {

  const subject = `You're invited to join BRIM CRM as a ${role}`;
  
  const text = `
    Hi there,
    
    ${inviterName} has invited you to join BRIM CRM as a ${role}.
    
    Click the link below to create your account:
    ${inviteUrl}
    
    This invitation will expire in 48 hours.
    
    Best regards,
    The BRIM CRM Team
  `;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563EB;">You're invited to join BRIM CRM</h2>
      <p style="font-size: 16px; line-height: 1.5;">
        Hi there,
      </p>
      <p style="font-size: 16px; line-height: 1.5;">
        <strong>${inviterName}</strong> has invited you to join BRIM CRM as a <strong>${role}</strong>.
      </p>
      <p style="font-size: 16px; line-height: 1.5;">
        Click the button below to create your account:
      </p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${inviteUrl}" style="background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">
          Create your account
        </a>
      </p>
      <p style="font-size: 14px; color: #666;">
        This invitation will expire in 48 hours.
      </p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
      <p style="font-size: 14px; color: #666;">
        If the button doesn't work, copy and paste this URL into your browser:
        <br>
        <a href="${inviteUrl}" style="color: #2563EB;">${inviteUrl}</a>
      </p>
    </div>
  `;
  
  return sendEmail({
    to,
    subject,
    text,
    html
  });
}