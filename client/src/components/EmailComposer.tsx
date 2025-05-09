import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogClose
} from "@/components/ui/dialog";
import { Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import EmailSignature, { getEmailSignatureHtml } from "@/components/EmailSignature";

interface EmailComposerProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTo?: string;
  defaultSubject?: string;
  dealId?: number;
  personId?: number;
  onEmailSent?: () => void;
}

const EmailComposer = ({
  isOpen,
  onClose,
  defaultTo = '',
  defaultSubject = '',
  dealId,
  personId,
  onEmailSent
}: EmailComposerProps) => {
  const { toast } = useToast();
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState('');
  const [includeSignature, setIncludeSignature] = useState(true);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Apply LTR direction and cleanup on unmount
  useEffect(() => {
    // Set text direction when the component mounts
    if (editorRef.current) {
      editorRef.current.style.direction = 'ltr';
      editorRef.current.style.textAlign = 'left';
    }

    // Reset when component unmounts
    return () => {
      setBody('');
    };
  }, []);

  // Mutation for sending email
  const sendEmailMutation = useMutation({
    mutationFn: async (data: { 
      to: string; 
      subject: string; 
      body: string; 
      dealId?: number; 
      personId?: number;
      includeSignature?: boolean;
    }) => {
      console.log("Starting to send email to:", data.to);
      
      try {
        // Keep the email body as plain text (now with HTML for line breaks)
        // The server will handle proper HTML formatting
        console.log("Making API request to send email");
        
        const res = await apiRequest('POST', '/api/gmail/send', data);
        
        // For debugging
        console.log("Email response received, status:", res.status, "ok:", res.ok);
        
        // If successful, return early
        if (res.ok) {
          try {
            // Try to parse the JSON response
            const jsonData = await res.json();
            console.log("Success response data:", jsonData);
            return jsonData;
          } catch (e) {
            // If can't parse JSON but response was OK, still return success
            console.log("Response was OK but not JSON parseable");
            return { success: true };
          }
        }
        
        // Handle error response
        console.log("Email send failed with status:", res.status);
        
        // Get detailed error message
        let errorMessage = "Failed to send email";
        let responseText = "";
        
        try {
          // Get the response text
          responseText = await res.text();
          console.log("Error response text:", responseText);
          
          // Try to parse as JSON
          if (responseText && responseText.trim().startsWith('{')) {
            try {
              const errorData = JSON.parse(responseText);
              console.log("Parsed error data:", errorData);
              
              if (errorData && errorData.message) {
                errorMessage = errorData.message;
              }
            } catch (jsonError) {
              console.error("Failed to parse error JSON:", jsonError);
              // If not parseable as JSON, use the raw text
              if (responseText && responseText.length > 0) {
                errorMessage = responseText;
              }
            }
          } else if (responseText) {
            // Use plain text response as error message
            errorMessage = responseText;
          }
        } catch (textError) {
          console.error("Error getting response text:", textError);
        }
        
        // Throw with the error message
        console.error("Final error message:", errorMessage);
        throw new Error(errorMessage);
      } catch (error: any) {
        // Log the full error
        console.error("Email send error:", error);
        
        // Throw a clean error message
        const message = error.message || "Failed to send email";
        console.error("Throwing error with message:", message);
        throw new Error(message);
      }
    },
    onSuccess: () => {
      toast({
        title: "Email sent",
        description: "Your email was sent successfully",
      });
      resetForm();
      if (onEmailSent) {
        onEmailSent();
      }
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send email",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setTo(defaultTo);
    setSubject(defaultSubject);
    setBody('');
    
    // Reset the textarea directly as well
    if (editorRef.current) {
      editorRef.current.value = '';
    }
  };

  // Get user and company data for the signature
  const { user: authUser } = useAuth();
  const { data: companyData } = useQuery({
    queryKey: ['/api/company'],
    enabled: includeSignature,
  });

  // Function to convert plain text to HTML
  const convertToHtml = (text: string): string => {
    // First escape any existing HTML
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    
    // Preserve line breaks by converting them to <br> tags
    return escaped.replace(/\n/g, '<br>');
  };

  const handleSendEmail = async () => {
    if (!to) {
      toast({
        title: "Missing recipient",
        description: "Please specify a recipient email address",
        variant: "destructive",
      });
      return;
    }

    if (!subject) {
      toast({
        title: "Missing subject",
        description: "Please provide an email subject",
        variant: "destructive",
      });
      return;
    }

    if (!body) {
      toast({
        title: "Missing body",
        description: "Please write some content for your email",
        variant: "destructive",
      });
      return;
    }

    try {
      // Convert plain text to HTML
      const htmlBody = convertToHtml(body);
      
      // Prepare email body with or without signature
      let emailBody = htmlBody;
      
      // Add signature if enabled
      if (includeSignature && authUser) {
        // Get HTML signature and append it to the email body
        // Cast company data to the correct type
        const signatureHtml = await getEmailSignatureHtml(
          authUser as any, 
          companyData ? companyData as any : null
        );
        emailBody = `${htmlBody}<br><br>${signatureHtml}`;
      }

      sendEmailMutation.mutate({
        to,
        subject,
        body: emailBody,
        dealId,
        personId,
        includeSignature
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to prepare email with signature",
        variant: "destructive",
      });
    }
  };

  // Simple text formatting functions for plain textarea
  const handleBold = () => {
    // We'll just use markdown style formatting for plaintext
    if (editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      const selectedText = body.substring(start, end);
      const newText = `**${selectedText}**`;
      
      const newBody = body.substring(0, start) + newText + body.substring(end);
      setBody(newBody);
      
      // Refocus after update
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          editorRef.current.setSelectionRange(start + 2, end + 2);
        }
      }, 0);
    }
  };

  const handleItalic = () => {
    if (editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      const selectedText = body.substring(start, end);
      const newText = `_${selectedText}_`;
      
      const newBody = body.substring(0, start) + newText + body.substring(end);
      setBody(newBody);
      
      // Refocus after update
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          editorRef.current.setSelectionRange(start + 1, end + 1);
        }
      }, 0);
    }
  };

  const handleUnderline = () => {
    if (editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      const selectedText = body.substring(start, end);
      const newText = `_${selectedText}_`;
      
      const newBody = body.substring(0, start) + newText + body.substring(end);
      setBody(newBody);
      
      // Refocus after update
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          editorRef.current.setSelectionRange(start + 1, end + 1);
        }
      }, 0);
    }
  };

  const handleBulletList = () => {
    if (editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      const selectedText = body.substring(start, end);
      
      // Split text by newlines and add bullets
      const bulletedText = selectedText
        .split('\n')
        .map(line => line.trim() ? `• ${line}` : line)
        .join('\n');
      
      const newBody = body.substring(0, start) + bulletedText + body.substring(end);
      setBody(newBody);
      
      // Refocus after update
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          editorRef.current.setSelectionRange(start, start + bulletedText.length);
        }
      }, 0);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Compose Email</DialogTitle>
          <DialogDescription>
            Send an email directly from the CRM through your Gmail account
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <Label htmlFor="to" className="text-right font-medium">To:</Label>
            <Input
              id="to"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              className="col-span-1"
            />
          </div>
          
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <Label htmlFor="subject" className="text-right font-medium">Subject:</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              className="col-span-1"
            />
          </div>
          
          <div className="space-y-2">
            <div className="flex space-x-1 border-b pb-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleBold}
                className="font-bold"
              >
                B
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleItalic}
                className="italic"
              >
                I
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleUnderline}
                className="underline"
              >
                U
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleBulletList}
              >
                • List
              </Button>
            </div>
            
            <textarea
              ref={editorRef}
              className="min-h-[200px] max-h-[400px] w-full overflow-y-auto border rounded-md p-3 focus:outline-none focus:ring-1 focus:ring-blue-500 text-left"
              onChange={(e) => setBody(e.target.value)}
              value={body}
              placeholder="Write your email here..."
              style={{ 
                direction: 'ltr', 
                textAlign: 'left',
                resize: 'vertical'
              }}
            />
            
            {/* Email Signature Toggle */}
            <div className="flex items-center justify-end space-x-2 pt-2">
              <Label htmlFor="include-signature" className="text-sm text-gray-500">
                Include signature
              </Label>
              <Switch
                id="include-signature"
                checked={includeSignature}
                onCheckedChange={setIncludeSignature}
              />
            </div>
            
            {/* Email Signature Preview */}
            {includeSignature && <EmailSignature />}
          </div>
        </div>
        
        <DialogFooter className="flex justify-between">
          <DialogClose asChild>
            <Button variant="ghost" type="button">
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </DialogClose>
          
          <Button
            type="button"
            onClick={handleSendEmail}
            disabled={sendEmailMutation.isPending}
          >
            {sendEmailMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send Email"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EmailComposer;