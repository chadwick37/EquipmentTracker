import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Mail, MailOpen, RefreshCw } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import EmailComposer from "@/components/EmailComposer";

interface Email {
  id: number;
  subject: string;
  fromEmail: string;
  fromName: string | null;
  toEmail: string;
  toName: string | null;
  date: string;
  snippet: string;
  isInbound: boolean;
}

interface EmailListProps {
  personId: number;
  dealId?: number;  // Make dealId optional
  personEmail?: string;
  personName?: string;
}

const EmailList = ({ personId, dealId, personEmail, personName }: EmailListProps) => {
  const [isComposingEmail, setIsComposingEmail] = useState(false);
  const [selectedEmailId, setSelectedEmailId] = useState<number | null>(null);

  // Query for loading emails
  const {
    data: emails = [],
    isLoading,
    isError,
    refetch
  } = useQuery<Email[]>({
    queryKey: [`/api/gmail/emails?personId=${personId}`],
    staleTime: 5 * 60 * 1000,
    refetchInterval: false,
  });

  // Query for checking Gmail connection status
  const { data: gmailStatus } = useQuery<{ connected: boolean, enabled: boolean }>({
    queryKey: ['/api/gmail/status'],
  });

  // Handle email sync
  const handleSync = async () => {
    try {
      // First trigger the sync API
      await fetch('/api/gmail/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      // Then refetch the emails
      await refetch();
    } catch (error) {
      console.error("Error syncing emails:", error);
    }
  };

  // Compose new email
  const handleComposeEmail = () => {
    setIsComposingEmail(true);
  };

  // Toggle expanded email
  const toggleEmail = (id: number) => {
    if (selectedEmailId === id) {
      setSelectedEmailId(null);
    } else {
      setSelectedEmailId(id);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Emails</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Emails</CardTitle>
        <div className="flex gap-2">
          {gmailStatus?.connected && gmailStatus?.enabled && (
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleSync} 
              className="flex items-center gap-1"
            >
              <RefreshCw className="h-4 w-4" />
              Sync
            </Button>
          )}
          <Button 
            size="sm" 
            onClick={handleComposeEmail} 
            className="flex items-center gap-1"
          >
            <Mail className="h-4 w-4" />
            New Email
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {gmailStatus?.connected ? (
          emails.length > 0 ? (
            <ScrollArea className={emails.length > 5 ? "h-96" : ""}>
              <div className="space-y-4 pr-4">
                {emails.map((email) => (
                  <div 
                    key={email.id} 
                    className="border rounded-md p-3 hover:border-primary cursor-pointer"
                    onClick={() => toggleEmail(email.id)}
                  >
                    <div className="flex justify-between">
                      <div className="flex items-center gap-2">
                        {email.isInbound ? (
                          <MailOpen className="h-4 w-4 text-green-600" />
                        ) : (
                          <Mail className="h-4 w-4 text-blue-600" />
                        )}
                        <span className="font-medium">{email.subject}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {formatDate(new Date(email.date))}
                      </span>
                    </div>
                    
                    <div className="mt-1 text-sm text-muted-foreground">
                      {email.isInbound ? (
                        <span>From: {email.fromName || email.fromEmail}</span>
                      ) : (
                        <span>To: {email.toName || email.toEmail}</span>
                      )}
                    </div>
                    
                    <div className="mt-2 text-sm">
                      {email.snippet}
                    </div>
                    
                    {selectedEmailId === email.id && (
                      <div className="mt-3 pt-3 border-t text-sm">
                        {/* Email details when expanded */}
                        <div className="mb-2">
                          <strong>From:</strong> {email.fromName ? `${email.fromName} <${email.fromEmail}>` : email.fromEmail}
                        </div>
                        <div className="mb-2">
                          <strong>To:</strong> {email.toName ? `${email.toName} <${email.toEmail}>` : email.toEmail}
                        </div>
                        <div className="mb-2">
                          <strong>Date:</strong> {new Date(email.date).toLocaleString()}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <p>No emails found for this contact.</p>
              <Button 
                variant="outline" 
                className="mt-3"
                onClick={handleSync}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Sync Emails
              </Button>
            </div>
          )
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <p>Gmail integration is not set up. To view emails, connect Gmail in settings.</p>
            <Button 
              variant="outline" 
              className="mt-3"
              onClick={() => window.location.href = '/settings?tab=integrations'}
            >
              <Mail className="h-4 w-4 mr-2" />
              Connect Gmail
            </Button>
          </div>
        )}
      </CardContent>

      {/* Email Composer */}
      <EmailComposer 
        isOpen={isComposingEmail}
        onClose={() => setIsComposingEmail(false)}
        defaultTo={personEmail || ''}
        defaultSubject=""
        dealId={dealId}
        personId={personId}
        onEmailSent={() => {
          // Refetch emails after sending
          queryClient.invalidateQueries({ queryKey: [`/api/gmail/emails?personId=${personId}`] });
        }}
      />
    </Card>
  );
};

export default EmailList;