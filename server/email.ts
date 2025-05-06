import { MailService } from '@sendgrid/mail';

// Make sure the API key is set
if (!process.env.SENDGRID_API_KEY) {
  console.warn('Warning: SENDGRID_API_KEY environment variable is not set. Email functionality will be disabled.');
}

// Initialize SendGrid mail service
const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY as string);

// Default sender email address - you can customize this
const DEFAULT_FROM_EMAIL = 'noreply@brimcrm.com';

/**
 * Send an email using SendGrid
 */
export async function sendEmail({
  to,
  subject,
  text,
  html,
  from = DEFAULT_FROM_EMAIL
}: {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.error('SENDGRID_API_KEY is not set');
    return false;
  }

  try {
    await mailService.send({
      to,
      from,
      subject,
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}