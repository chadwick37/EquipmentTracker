import { Router, Request, Response } from "express";
import { storage } from "../storage";
import * as gmailService from "../gmail";
import crypto from "crypto";
import { google } from "googleapis";

/**
 * Gmail API Routes
 */
export const gmailRouter = Router();

/**
 * Check if a user has Gmail integration set up
 */
gmailRouter.get("/status", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user!.id;
    const credentials = await storage.getGmailCredentialsByUserId(userId);

    if (!credentials) {
      return res.json({
        connected: false,
        enabled: false,
        email: null,
        lastSyncedAt: null,
      });
    }

    // Check if credentials are still valid by testing token refresh
    let isValidAuth = true;
    let needsReauth = false;

    if (credentials.enabled) {
      try {
        // Try to validate the credentials by checking if they can be refreshed
        await gmailService.checkAndRefreshToken(credentials);
      } catch (error) {
        console.log(`Gmail credentials for user ${userId} are invalid:`, error.message);
        isValidAuth = false;
        needsReauth = true;
        
        // Disable the credentials if they're invalid
        await storage.enableGmailCredentials(credentials.id, false);
      }
    }

    res.json({
      connected: isValidAuth,
      enabled: credentials.enabled && isValidAuth,
      email: credentials.email,
      lastSyncedAt: credentials.lastSyncedAt,
      needsReauth: needsReauth,
      authExpired: !isValidAuth,
    });
  } catch (error) {
    console.error("Error checking Gmail status:", error);
    res.status(500).json({ message: "Failed to check Gmail status" });
  }
});

/**
 * Start the OAuth flow by redirecting to Google's authorization page
 */
gmailRouter.get("/auth", (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Generate a state token to prevent CSRF
    const state = crypto.randomBytes(16).toString("hex");
    (req.session as any).gmailOAuthState = state;
    
    // Store the current host for the callback
    const protocol = req.protocol;
    const host = req.get('host') || '';
    const currentHost = `${protocol}://${host}`;
    (req.session as any).gmailOAuthHost = currentHost;
    
    // Create the full redirect URL
    const redirectUrl = `${currentHost}/api/gmail/oauth-callback`;

    // Get the authorization URL with the correct redirect URL
    const authUrl = gmailService.getAuthUrl(state, redirectUrl);

    // Return the auth URL
    res.json({ authUrl });
  } catch (error) {
    console.error("Error starting Gmail OAuth flow:", error);
    res.status(500).json({ message: "Failed to start Gmail OAuth flow" });
  }
});

/**
 * Handle the OAuth callback from Google
 */
gmailRouter.get("/oauth-callback", async (req, res) => {
  try {
    const { code, state } = req.query as { code: string; state: string };

    // Verify state token to prevent CSRF
    if (!(req.session as any).gmailOAuthState || (req.session as any).gmailOAuthState !== state) {
      return res.status(400).send(`
        <html>
          <head><title>Authentication Failed</title></head>
          <body>
            <h1>Authentication Failed</h1>
            <p>Invalid state parameter. Please try again.</p>
            <script>
              setTimeout(() => {
                window.close();
              }, 3000);
            </script>
          </body>
        </html>
      `);
    }

    // Clear the state token
    delete (req.session as any).gmailOAuthState;

    // Check if user is authenticated
    if (!req.isAuthenticated()) {
      return res.status(401).send(`
        <html>
          <head><title>Authentication Failed</title></head>
          <body>
            <h1>Authentication Failed</h1>
            <p>You need to be logged in to connect your Gmail account.</p>
            <script>
              setTimeout(() => {
                window.close();
              }, 3000);
            </script>
          </body>
        </html>
      `);
    }

    const userId = req.user!.id;

    // Get the host stored during the auth request
    const storedHost = (req.session as any).gmailOAuthHost;
    const redirectUri = storedHost ? `${storedHost}/api/gmail/oauth-callback` : undefined;
    
    // Make sure we're using the same redirect URI for the token exchange
    const oauth2Client = gmailService.createOAuth2Client(redirectUri);
    
    // Exchange the authorization code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    
    // Set the credentials for user profile request
    oauth2Client.setCredentials(tokens);
    
    // Use the OAuth client to get Gmail user profile
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    const profile = await gmail.users.getProfile({ userId: "me" });
    const email = profile.data.emailAddress;

    // Check if credentials already exist for this user
    const existingCredentials = await storage.getGmailCredentialsByUserId(userId);

    if (existingCredentials) {
      // Update existing credentials
      await storage.updateGmailCredentials(existingCredentials.id, {
        email: email || existingCredentials.email,
        accessToken: tokens.access_token || existingCredentials.accessToken,
        refreshToken: tokens.refresh_token || existingCredentials.refreshToken, // Keep existing refresh token if not provided
        expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : existingCredentials.expiryDate,
        scope: tokens.scope || existingCredentials.scope,
        enabled: true,
      });
    } else {
      // Create new credentials
      await storage.createGmailCredentials({
        userId,
        email: email || '',
        accessToken: tokens.access_token || '',
        refreshToken: tokens.refresh_token || '',
        expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : new Date(),
        scope: tokens.scope || '',
        enabled: true,
      });
    }

    // Return a success message to the user
    res.send(`
      <html>
        <head><title>Gmail Connected</title></head>
        <body>
          <h1>Gmail Connected Successfully</h1>
          <p>Your Gmail account (${email}) has been connected to BRIM CRM.</p>
          <p>You can now close this window and return to the application.</p>
          <script>
            window.opener.postMessage({ type: 'GMAIL_CONNECTED', email: '${email}' }, '*');
            setTimeout(() => {
              window.close();
            }, 3000);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error("Error handling Gmail OAuth callback:", error);
    res.status(500).send(`
      <html>
        <head><title>Authentication Failed</title></head>
        <body>
          <h1>Authentication Failed</h1>
          <p>An error occurred while connecting your Gmail account. Please try again.</p>
          <script>
            setTimeout(() => {
              window.close();
            }, 3000);
          </script>
        </body>
      </html>
    `);
  }
});

/**
 * Disconnect Gmail integration
 */
gmailRouter.post("/disconnect", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user!.id;
    const credentials = await storage.getGmailCredentialsByUserId(userId);

    if (!credentials) {
      return res.status(404).json({ message: "Gmail integration not found" });
    }

    // Delete credentials
    await storage.deleteGmailCredentials(credentials.id);

    res.json({ success: true });
  } catch (error) {
    console.error("Error disconnecting Gmail:", error);
    res.status(500).json({ message: "Failed to disconnect Gmail" });
  }
});

/**
 * Enable/disable Gmail integration
 */
gmailRouter.post("/toggle", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { enabled } = req.body;
    const userId = req.user!.id;
    const credentials = await storage.getGmailCredentialsByUserId(userId);

    if (!credentials) {
      return res.status(404).json({ message: "Gmail integration not found" });
    }

    // Update enabled status
    const updatedCredentials = await storage.enableGmailCredentials(credentials.id, enabled);

    res.json({
      connected: true,
      enabled: updatedCredentials?.enabled || false,
      email: updatedCredentials?.email,
      lastSyncedAt: updatedCredentials?.lastSyncedAt,
    });
  } catch (error) {
    console.error("Error toggling Gmail:", error);
    res.status(500).json({ message: "Failed to toggle Gmail" });
  }
});

/**
 * Sync emails from Gmail
 */
gmailRouter.post("/sync", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user!.id;
    const credentials = await storage.getGmailCredentialsByUserId(userId);

    if (!credentials) {
      return res.status(404).json({ message: "Gmail integration not found" });
    }

    if (!credentials.enabled) {
      return res.status(400).json({ message: "Gmail integration is disabled" });
    }

    // Start email sync process
    const processedCount = await gmailService.syncGmailEmails(userId);

    // Return result
    res.json({
      success: true,
      processedCount,
    });
  } catch (error) {
    console.error("Error syncing Gmail emails:", error);
    res.status(500).json({ message: "Failed to sync Gmail emails" });
  }
});

/**
 * Get synced emails
 */
gmailRouter.get("/emails", async (req, res) => {
  try {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user!.id;
    let personId = req.query.personId ? parseInt(req.query.personId as string) : undefined;

    // Get emails
    let emails;
    if (personId) {
      emails = await storage.getEmailMessagesByPersonId(personId);
    } else {
      emails = await storage.getEmailMessages(userId);
    }

    res.json(emails);
  } catch (error) {
    console.error("Error fetching Gmail emails:", error);
    res.status(500).json({ message: "Failed to fetch Gmail emails" });
  }
});

/**
 * Send email via Gmail
 */
gmailRouter.post("/send", async (req, res) => {
  try {
    console.log("Gmail send API called");
    
    if (!req.isAuthenticated()) {
      console.log("Unauthorized access attempt");
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { to, subject, body, personId, dealId, includeSignature } = req.body;
    const userId = req.user!.id;
    
    console.log(`User ${userId} sending email to ${to}, subject: "${subject.substring(0, 30)}...", body length: ${body?.length || 0}`);
    console.log("Email parameters:", { personId, dealId, includeSignature });

    // Validate required fields
    if (!to || !subject || !body) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Get Gmail credentials
    const credentials = await storage.getGmailCredentialsByUserId(userId);

    // Get person details if personId is provided
    let toName;
    if (personId) {
      const person = await storage.getPerson(personId);
      toName = person?.contactName;
    }
    
    // Log for debugging
    console.log('Sending email to:', to);
    console.log('Subject:', subject);
    console.log('Body begins with:', body.substring(0, 50));
    
    let emailSent = false;
    let gmailMessageId;
    
    // Try Gmail first if credentials exist and are enabled
    if (credentials && credentials.enabled) {
      try {
        gmailMessageId = await gmailService.sendGmailEmail(
          credentials,
          to,
          subject,
          body,
          toName
        );
        emailSent = true;
        console.log('Email sent successfully via Gmail');
      } catch (error) {
        console.error('Gmail sending failed, falling back to SendGrid:', error);
        // Continue to SendGrid fallback
      }
    }
    
    // Fallback to SendGrid if Gmail failed or is not available
    if (!emailSent) {
      try {
        const { sendEmail } = await import('../email');
        const success = await sendEmail({
          to: to,
          subject: subject,
          html: body,
          text: body.replace(/<[^>]*>/g, '') // Strip HTML for text version
        });
        
        if (success) {
          emailSent = true;
          console.log('Email sent successfully via SendGrid');
        } else {
          throw new Error('SendGrid email sending failed');
        }
      } catch (error) {
        console.error('SendGrid sending failed:', error);
        return res.status(500).json({ 
          success: false, 
          message: "Failed to send email via both Gmail and SendGrid" 
        });
      }
    }

    // Create activity record if we have either a deal or a person
    let activity;
    if (dealId || personId) {
      // Strip out the signature if it's included for activity log
      // Look for a signature marker in the body (the margin-top div that starts the signature)
      let cleanBody = body;
      const signatureIndex = body.indexOf('<div style="margin-top:20px;padding-top:20px;border-top:');
      if (signatureIndex > 0) {
        cleanBody = body.substring(0, signatureIndex);
      }
      
      // Convert HTML to plain text for the activity description
      const plainTextBody = cleanBody.replace(/<br\s*\/?>/gi, '\n')
                                     .replace(/<p\s*\/?>(.+?)<\/p>/gi, '$1\n\n')
                                     .replace(/<[^>]*>/g, "")
                                     .trim();
      
      activity = await storage.createActivity({
        type: "Email",
        description: `Subject: ${subject}\n\n${plainTextBody}`,
        dealId: dealId || null, // Make dealId optional
        personId: personId || null,
        createdBy: userId,
        notifyOwner: false,
        notifyOthers: false,
      });
    }

    // Strip HTML tags and clean up the email body for storage
    // First, extract the content part of the email (without signature)
    let cleanBodyForSnippet = body;
    let cleanBodyHtml = body;
    let cleanBodyText = body;
    
    // Strip out the signature for the snippet and bodyText
    const signatureIndex = body.indexOf('<div style="margin-top:20px;padding-top:20px;border-top:');
    if (signatureIndex > 0) {
      cleanBodyForSnippet = body.substring(0, signatureIndex);
    }
    
    // Create a plain text version for the bodyText field by stripping all HTML tags
    cleanBodyText = cleanBodyForSnippet.replace(/<[^>]*>/g, "");
    
    // For snippet, get the first ~100 characters of text content
    const snippet = cleanBodyText.substring(0, 100);
    
    // Store email message
    const emailMessage = await storage.createEmailMessage({
      userId,
      personId: personId || null,
      gmailMessageId,
      threadId: gmailMessageId, // Same as message ID for sent messages
      subject,
      snippet: snippet,
      bodyHtml: cleanBodyHtml, // Keep HTML formatting for the HTML version
      bodyText: cleanBodyText, // Text-only version
      fromEmail: credentials.email,
      fromName: `${req.user!.firstName} ${req.user!.lastName}`,
      toEmail: to,
      toName: toName || null,
      date: new Date(),
      isInbound: false,
      activityId: activity?.id || null, // Activity may be undefined if no deal or person
      processed: true,
    });

    console.log("Email sent successfully, sending response");
    
    // Create a meaningful success response
    // Don't include large objects in the response as they may cause JSON serialization issues
    res.status(200).json({
      success: true,
      emailId: gmailMessageId,
      message: "Email sent successfully",
      activityId: activity?.id || null,
      emailMessageId: emailMessage?.id || null
    });
  } catch (error: any) {
    console.error("Error sending Gmail email:", error);
    
    // Extract detailed error message if available
    let errorMessage = "Failed to send email";
    let statusCode = 500;
    
    if (error.message) {
      errorMessage = error.message;
      
      // Set appropriate status codes for common errors
      if (error.message.includes("quota") || error.message.includes("rate limit")) {
        statusCode = 429; // Too Many Requests
        errorMessage = "Email sending rate limit exceeded. Please try again later.";
      } else if (error.message.includes("authentication") || error.message.includes("auth")) {
        statusCode = 401; // Unauthorized
        errorMessage = "Gmail authentication error. Please reconnect your Gmail account.";
      } else if (error.message.includes("invalid") && error.message.includes("email")) {
        statusCode = 400; // Bad Request
        errorMessage = "Invalid email address format.";
      }
    }
    
    // Log more details if available
    if (error.response) {
      console.error("API Error Response:", error.response.data || error.response);
      
      if (error.response.data) {
        if (typeof error.response.data === 'string') {
          errorMessage = error.response.data;
        } else if (error.response.data.error) {
          const googleError = error.response.data.error;
          errorMessage = googleError.message || errorMessage;
          
          // Log detailed error info for debugging
          if (googleError.errors && googleError.errors.length > 0) {
            console.error("Detailed Gmail API error:", googleError.errors[0]);
          }
        }
      }
    }
    
    // Send a clearly formatted error response
    res.status(statusCode).json({ 
      success: false,
      message: errorMessage
    });
  }
});