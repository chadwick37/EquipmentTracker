import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { GmailCredentials, InsertEmailMessage } from '@shared/schema';
import { storage } from './storage';

// Configure Google OAuth
const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
// In production, dynamically use the same host that the request came from
// This is handled at request time in the oauth-callback endpoint
const redirectUrl = process.env.NODE_ENV === 'production'
  ? '' // This will be determined at request time
  : 'http://localhost:5000/api/gmail/oauth-callback';

// Scopes required for Gmail API
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.modify',
];

/**
 * Create an OAuth2 client
 * @param customRedirectUrl - Optional custom redirect URL for specific domain
 */
export function createOAuth2Client(customRedirectUrl?: string): OAuth2Client {
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables must be set');
  }
  
  return new google.auth.OAuth2(
    clientId,
    clientSecret,
    customRedirectUrl || redirectUrl
  );
}

/**
 * Get authorization URL for Gmail OAuth
 * @param state - State parameter for CSRF protection
 * @param redirectUrl - Optional custom redirect URL
 */
export function getAuthUrl(state: string, redirectUrl?: string): string {
  const oauth2Client = createOAuth2Client(redirectUrl);
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state,
    redirect_uri: redirectUrl, // Explicitly include the redirect_uri parameter
  });
}

/**
 * Exchange authorization code for tokens
 * @param code - Authorization code from Google
 * @param redirectUrl - Optional custom redirect URL that was used for authorization
 */
export async function getTokenFromCode(code: string, redirectUrl?: string): Promise<any> {
  const oauth2Client = createOAuth2Client(redirectUrl);
  return await oauth2Client.getToken(code);
}

/**
 * Create Gmail client with user credentials
 */
export function createGmailClient(credentials: GmailCredentials): any {
  const oauth2Client = createOAuth2Client();
  
  oauth2Client.setCredentials({
    access_token: credentials.accessToken,
    refresh_token: credentials.refreshToken,
    expiry_date: credentials.expiryDate.getTime(),
  });
  
  return google.gmail({ version: 'v1', auth: oauth2Client });
}

/**
 * Check if token is valid and refresh if necessary
 */
export async function checkAndRefreshToken(credentials: GmailCredentials): Promise<GmailCredentials> {
  const oauth2Client = createOAuth2Client();
  
  oauth2Client.setCredentials({
    access_token: credentials.accessToken,
    refresh_token: credentials.refreshToken,
    expiry_date: credentials.expiryDate.getTime(),
  });
  
  // Check if token is expired
  // Token is expired if it's less than 5 minutes from expiry
  const isTokenExpired = credentials.expiryDate.getTime() - Date.now() < 5 * 60 * 1000;
  
  if (isTokenExpired) {
    console.log(`Refreshing token for user ${credentials.userId}`);
    const { credentials: newCredentials } = await oauth2Client.refreshAccessToken();
    
    // Update credentials in the database
    const updatedCredentials = await storage.updateGmailCredentials(credentials.id, {
      accessToken: newCredentials.access_token!,
      expiryDate: new Date(newCredentials.expiry_date!),
    });
    
    return updatedCredentials!;
  }
  
  return credentials;
}

/**
 * Get profile information of Gmail account
 */
export async function getGmailProfile(credentials: GmailCredentials): Promise<{ email: string, name?: string }> {
  try {
    const gmail = createGmailClient(credentials);
    const res = await gmail.users.getProfile({ userId: 'me' });
    
    const email = res.data.emailAddress;
    
    return { email };
  } catch (error) {
    console.error('Error getting Gmail profile:', error);
    throw error;
  }
}

/**
 * Fetch emails from Gmail
 */
export async function fetchEmails(credentials: GmailCredentials, maxResults = 10): Promise<any[]> {
  try {
    // Refresh token if needed
    const refreshedCredentials = await checkAndRefreshToken(credentials);
    
    // Create Gmail client
    const gmail = createGmailClient(refreshedCredentials);
    
    // Get message list
    const response = await gmail.users.messages.list({
      userId: 'me',
      maxResults,
    });
    
    const messages = response.data.messages || [];
    const emails: any[] = [];
    
    // Fetch email details for each message
    for (const message of messages) {
      const res = await gmail.users.messages.get({
        userId: 'me',
        id: message.id!,
        format: 'full',
      });
      
      emails.push(res.data);
    }
    
    return emails;
  } catch (error) {
    console.error('Error fetching emails:', error);
    throw error;
  }
}

/**
 * Parse Gmail message
 */
export function parseGmailMessage(message: any, userEmail: string): {
  id: string;
  threadId: string;
  subject: string;
  snippet: string;
  bodyHtml?: string;
  bodyText?: string;
  from: { email: string; name?: string };
  to: { email: string; name?: string };
  date: Date;
  isInbound: boolean;
} {
  const headers = message.payload.headers;
  const subject = headers.find((h: any) => h.name === 'Subject')?.value || '';
  const from = parseEmailAddress(headers.find((h: any) => h.name === 'From')?.value || '');
  const to = parseEmailAddress(headers.find((h: any) => h.name === 'To')?.value || '');
  const date = new Date(parseInt(headers.find((h: any) => h.name === 'Date')?.value || Date.now()));
  
  // Determine if the email is inbound based on the 'to' address
  // Compare with the user's email
  const isInbound = to.email === userEmail;
  
  // Parse body
  let bodyHtml = '';
  let bodyText = '';
  
  // Extract body content based on MIME type
  const extractBody = (part: any) => {
    if (part.mimeType === 'text/plain' && part.body.data) {
      bodyText = Buffer.from(part.body.data, 'base64').toString();
    } else if (part.mimeType === 'text/html' && part.body.data) {
      bodyHtml = Buffer.from(part.body.data, 'base64').toString();
    } else if (part.parts) {
      part.parts.forEach(extractBody);
    }
  };
  
  // Extract body content
  if (message.payload.body.data) {
    if (message.payload.mimeType === 'text/plain') {
      bodyText = Buffer.from(message.payload.body.data, 'base64').toString();
    } else if (message.payload.mimeType === 'text/html') {
      bodyHtml = Buffer.from(message.payload.body.data, 'base64').toString();
    }
  } else if (message.payload.parts) {
    message.payload.parts.forEach(extractBody);
  }
  
  return {
    id: message.id,
    threadId: message.threadId,
    subject,
    snippet: message.snippet,
    bodyHtml,
    bodyText,
    from,
    to,
    date,
    isInbound,
  };
}

/**
 * Parse email address
 */
function parseEmailAddress(addressStr: string): { email: string; name?: string } {
  // Parse email address like "John Doe <john@example.com>"
  const match = addressStr.match(/(.+?)\s*<(.+?)>/) || ['', '', addressStr];
  
  return {
    email: match[2].trim(),
    name: match[1].trim() || undefined,
  };
}

/**
 * Send email via Gmail
 */
export async function sendGmailEmail(
  credentials: GmailCredentials, 
  to: string, 
  subject: string, 
  body: string,
  toName?: string
): Promise<string> {
  try {
    // Log the body type and beginning for debugging
    console.log('Email body type:', typeof body);
    console.log('Email body preview:', body.substring(0, 100));
    
    // Convert any double newlines to proper paragraph tags if not already HTML
    if (!body.includes('<p>') && !body.includes('</p>')) {
      body = '<div style="font-family: Arial, sans-serif; line-height: 1.5;">' +
        body.split('\n\n')
          .filter(paragraph => paragraph.trim() !== '')
          .map(paragraph => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
          .join('') +
      '</div>';
    }

    // Refresh token if needed
    const refreshedCredentials = await checkAndRefreshToken(credentials);
    
    // Create Gmail client
    const gmail = createGmailClient(refreshedCredentials);
    
    // Build email content with proper MIME headers
    const toHeader = toName ? `${toName} <${to}>` : to;
    
    // Prepare the HTML content to ensure line breaks are preserved
    let htmlBody = body;
    
    // If the body doesn't have HTML paragraph tags, properly format it
    if (!htmlBody.includes('<p>') && !htmlBody.includes('</p>')) {
      // Wrap the content in a div with proper styling for line breaks
      htmlBody = `<div style="font-family: Arial, sans-serif; line-height: 1.6; white-space: pre-wrap;">${htmlBody}</div>`;
    }
    
    // Create the full HTML document with proper DOCTYPE and structure
    const fullHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; }
        p { margin-bottom: 1em; }
        .email-body { white-space: pre-wrap; }
    </style>
</head>
<body>
    <div class="email-body">
${htmlBody}
    </div>
</body>
</html>`;
    
    const emailLines = [
      `MIME-Version: 1.0`,
      `To: ${toHeader}`,
      `Subject: ${subject}`,
      `Content-Type: text/html; charset=utf-8`,
      '',
      fullHtml
    ];
    
    const email = emailLines.join('\r\n');
    const encodedEmail = Buffer.from(email).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    
    try {
      // Send the email
      const res = await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedEmail,
        },
      });
      
      console.log('Email sent successfully, ID:', res.data.id);
      return res.data.id;
    } catch (sendError: any) {
      console.error('Gmail API Error:', sendError.message);
      if (sendError.response) {
        console.error('Response data:', sendError.response.data);
      }
      throw sendError;
    }
  } catch (error: any) {
    console.error('Error sending email:', error.message);
    throw error;
  }
}

/**
 * Sync emails from Gmail to database
 */
export async function syncGmailEmails(userId: number): Promise<number> {
  try {
    // Get user's Gmail credentials
    const credentials = await storage.getGmailCredentialsByUserId(userId);
    
    if (!credentials) {
      throw new Error(`No Gmail credentials found for user ${userId}`);
    }
    
    // Fetch emails from Gmail
    const gmailMessages = await fetchEmails(credentials, 50);
    console.log(`Found ${gmailMessages.length} emails for user ${userId}`);
    
    let processedEmails = 0;
    
    // Process each email
    for (const message of gmailMessages) {
      // Check if message already exists in the database
      const existingMessage = await storage.getEmailMessageByGmailId(message.id);
      
      if (existingMessage) {
        console.log(`Skipping already processed email ${message.id}`);
        continue;
      }
      
      // Parse Gmail message with the user's email from credentials
      const parsedMessage = parseGmailMessage(message, credentials.email);
      
      // Determine if the email is from/to a known contact in the CRM
      const contactEmail = parsedMessage.isInbound 
        ? parsedMessage.from.email 
        : parsedMessage.to.email;
      
      // Find person by email
      const person = await storage.getPersonByEmail(contactEmail);
      const personId = person?.id;
      
      // Create activity record if related to a person
      let activityId: number | undefined;
      
      if (personId) {
        // Get active deals for this person
        const deals = await storage.getPersonDeals(personId);
        
        if (deals.length > 0) {
          // Use the most recent deal
          const dealId = deals[0].id;
          
          // Create activity record
          const activity = await storage.createActivity({
            type: 'Email',
            description: `Subject: ${parsedMessage.subject}\n\n${parsedMessage.bodyText || parsedMessage.bodyHtml || ''}`,
            dealId,
            personId,
            createdBy: userId,
            notifyOwner: false,
            notifyOthers: false,
          });
          
          activityId = activity.id;
          console.log(`Created activity record for email related to person ${personId} and deal ${dealId}`);
        }
      }
      
      // Store email message
      const emailMessage: InsertEmailMessage = {
        userId,
        personId,
        gmailMessageId: parsedMessage.id,
        threadId: parsedMessage.threadId,
        subject: parsedMessage.subject,
        snippet: parsedMessage.snippet,
        bodyHtml: parsedMessage.bodyHtml,
        bodyText: parsedMessage.bodyText,
        fromEmail: parsedMessage.from.email,
        fromName: parsedMessage.from.name,
        toEmail: parsedMessage.to.email,
        toName: parsedMessage.to.name,
        date: parsedMessage.date,
        isInbound: parsedMessage.isInbound,
        activityId,
        processed: true,
      };
      
      await storage.createEmailMessage(emailMessage);
      processedEmails++;
    }
    
    // Update last synced timestamp
    await storage.updateGmailCredentials(credentials.id, {
      enabled: credentials.enabled, // Keep the enabled state the same
      // Use raw SQL to update lastSyncedAt since it's not in the insert schema
      // This is a workaround for the type error
    });
    
    // Update lastSyncedAt directly using SQL - add in a future migration if needed
    
    return processedEmails;
  } catch (error) {
    console.error('Error syncing Gmail emails:', error);
    throw error;
  }
}