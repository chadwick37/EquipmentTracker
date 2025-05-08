import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const editorRef = useRef<HTMLDivElement>(null);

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
    mutationFn: async (data: { to: string; subject: string; body: string; dealId?: number; personId?: number }) => {
      const res = await apiRequest('POST', '/api/gmail/send', data);
      return await res.json();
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
    
    // Reset the contentEditable div directly as well
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
    }
  };

  const handleSendEmail = () => {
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

    sendEmailMutation.mutate({
      to,
      subject,
      body,
      dealId,
      personId
    });
  };

  // Simple text editor handlers
  const handleBold = () => {
    document.execCommand('bold', false);
    editorRef.current?.focus();
  };

  const handleItalic = () => {
    document.execCommand('italic', false);
    editorRef.current?.focus();
  };

  const handleUnderline = () => {
    document.execCommand('underline', false);
    editorRef.current?.focus();
  };

  const handleBulletList = () => {
    document.execCommand('insertUnorderedList', false);
    editorRef.current?.focus();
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
            
            <div
              ref={editorRef}
              contentEditable
              className="min-h-[200px] max-h-[400px] overflow-y-auto border rounded-md p-3 focus:outline-none focus:ring-1 focus:ring-blue-500 text-left"
              onInput={(e) => {
                // Ensure text direction is maintained
                if (e.currentTarget) {
                  e.currentTarget.style.direction = 'ltr';
                  e.currentTarget.style.textAlign = 'left';
                  setBody(e.currentTarget.innerHTML);
                }
              }}
              dir="ltr" // Force left-to-right text direction
              style={{ direction: 'ltr', textAlign: 'left' }} // Explicitly set text direction and alignment
              dangerouslySetInnerHTML={{ __html: body }}
            />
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