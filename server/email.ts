import sgMail from '@sendgrid/mail';

// Initialize SendGrid with API key
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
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
export async function sendEmail({
  to,
  subject,
  text,
  html
}: EmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('SENDGRID_API_KEY is not set. Email delivery is disabled.');
    return false;
  }

  // The from email should be verified in SendGrid
  const from = process.env.EMAIL_FROM || 'noreply@brimcrm.com';

  try {
    await sgMail.send({
      to,
      from,
      subject,
      text,
      html
    });
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

/**
 * Send an invitation email
 */
export async function sendInvitationEmail({
  email,
  inviterName,
  role,
  token
}: {
  email: string;
  inviterName: string;
  role: string;
  token: string;
}): Promise<boolean> {
  // Generate the invitation URL
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  const inviteUrl = `${baseUrl}/auth?token=${token}`;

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
    to: email,
    subject,
    text,
    html
  });
}