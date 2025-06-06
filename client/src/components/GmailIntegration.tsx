import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type GmailStatus = {
  connected: boolean;
  enabled: boolean;
  email?: string;
  lastSyncedAt?: string;
  needsReauth?: boolean;
  authExpired?: boolean;
};

const GmailIntegration = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);

  // Query for getting Gmail integration status
  const { 
    data: gmailStatus,
    isLoading,
    error
  } = useQuery<GmailStatus>({
    queryKey: ['/api/gmail/status'],
    enabled: !!user,
  });

  // Mutation for disconnecting Gmail
  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/gmail/disconnect');
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gmail/status'] });
      toast({
        title: "Gmail disconnected",
        description: "Your Gmail account has been disconnected from BRIM CRM",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Disconnect failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation for toggling Gmail integration
  const toggleMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest('POST', '/api/gmail/toggle', { enabled });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gmail/status'] });
      toast({
        title: gmailStatus?.enabled ? "Gmail integration disabled" : "Gmail integration enabled",
        description: gmailStatus?.enabled 
          ? "Gmail integration has been disabled" 
          : "Gmail integration has been enabled",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update Gmail integration",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation for syncing emails
  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/gmail/sync');
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/gmail/status'] });
      toast({
        title: "Emails synced",
        description: `Successfully synced ${data.processedCount} emails`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Function to initiate Gmail connection
  const connectGmail = () => {
    setIsConnecting(true);
    
    // Request the auth URL from the server
    fetch('/api/gmail/auth')
      .then(res => res.json())
      .then(data => {
        // Open the OAuth consent screen in a new window
        const authWindow = window.open(data.authUrl, 'gmail-auth', 'width=600,height=700');
        
        // Set up a message event listener to receive the success message
        const messageHandler = (event: MessageEvent) => {
          if (event.data && event.data.type === 'GMAIL_CONNECTED') {
            window.removeEventListener('message', messageHandler);
            setIsConnecting(false);
            queryClient.invalidateQueries({ queryKey: ['/api/gmail/status'] });
            toast({
              title: "Gmail connected",
              description: `Successfully connected Gmail account: ${event.data.email}`,
            });
          }
        };
        
        window.addEventListener('message', messageHandler);
        
        // If the window closes without success, remove the listener and show an error
        const checkClosed = setInterval(() => {
          if (authWindow?.closed) {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageHandler);
            setIsConnecting(false);
            // We can't know if the user just closed the window or if there was an error
            // So we'll just invalidate the query to get the latest status
            queryClient.invalidateQueries({ queryKey: ['/api/gmail/status'] });
          }
        }, 500);
      })
      .catch(error => {
        setIsConnecting(false);
        toast({
          title: "Connection failed",
          description: "Failed to initiate Gmail connection",
          variant: "destructive",
        });
      });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to load Gmail integration status. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Gmail Integration
        </CardTitle>
        <CardDescription>
          Connect your Gmail account to sync emails with your CRM contacts
        </CardDescription>
      </CardHeader>
      <CardContent>
        {gmailStatus?.authExpired && (
          <Alert variant="destructive" className="mb-4">
            <AlertTitle>Authentication Expired</AlertTitle>
            <AlertDescription>
              Your Gmail authentication has expired. Please reconnect your account to continue using Gmail integration.
            </AlertDescription>
          </Alert>
        )}
        {gmailStatus?.connected ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Connected Account</h4>
                <p className="text-sm text-muted-foreground">{gmailStatus.email}</p>
                {gmailStatus.lastSyncedAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Last synced: {new Date(gmailStatus.lastSyncedAt).toLocaleString()}
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <Label htmlFor="gmail-enabled">
                  {gmailStatus.enabled ? "Enabled" : "Disabled"}
                </Label>
                <Switch 
                  id="gmail-enabled" 
                  checked={gmailStatus.enabled}
                  disabled={toggleMutation.isPending}
                  onCheckedChange={(checked) => toggleMutation.mutate(checked)}
                />
              </div>
            </div>
            
            <div className="flex flex-col space-y-2">
              <Button 
                variant="outline" 
                className="w-full"
                disabled={syncMutation.isPending || !gmailStatus.enabled}
                onClick={() => syncMutation.mutate()}
              >
                {syncMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Syncing Emails...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Sync Emails
                  </>
                )}
              </Button>
              
              <Button 
                variant="destructive" 
                className="w-full"
                disabled={disconnectMutation.isPending}
                onClick={() => disconnectMutation.mutate()}
              >
                {disconnectMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Disconnecting...
                  </>
                ) : (
                  "Disconnect Gmail"
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Connect your Gmail account to automatically sync emails with contacts in your CRM.
              This will allow you to:
            </p>
            <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
              <li>View emails associated with contacts</li>
              <li>Send emails directly from the CRM</li>
              <li>Automatically track email communications</li>
            </ul>
            <Button 
              onClick={connectGmail}
              disabled={isConnecting}
              className="w-full"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Connect Gmail
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        <p>BRIM CRM will only access emails relevant to your CRM contacts.</p>
      </CardFooter>
    </Card>
  );
};

export default GmailIntegration;