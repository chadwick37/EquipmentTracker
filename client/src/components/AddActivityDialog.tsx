import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ActivityForm from "./ActivityForm";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { PlusCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Person {
  id: number;
  contactName: string;
  company?: string;
}

interface AddActivityDialogProps {
  dealId: number;
  salespersonId: number;
  people?: Person[];
  trigger?: React.ReactNode;
  onActivityAdded?: () => void;
}

export default function AddActivityDialog({
  dealId,
  salespersonId,
  people = [],
  trigger,
  onActivityAdded,
}: AddActivityDialogProps) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = async (data: any) => {
    try {
      await apiRequest("/api/activities", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: [`/api/deals/${dealId}/activities`] });
      
      if (data.personId) {
        queryClient.invalidateQueries({ queryKey: [`/api/people/${data.personId}/activities`] });
      }

      toast({
        title: "Activity added",
        description: "Your activity has been recorded successfully.",
      });

      setOpen(false);
      if (onActivityAdded) onActivityAdded();
    } catch (error) {
      console.error("Error creating activity:", error);
      toast({
        title: "Error",
        description: "There was a problem adding your activity.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-1">
            <PlusCircle className="h-4 w-4" /> Add Activity
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add New Activity</DialogTitle>
          <DialogDescription>
            Record a new activity for this deal. Fill out the form below to add details.
          </DialogDescription>
        </DialogHeader>
        <ActivityForm
          dealId={dealId}
          salespersonId={salespersonId}
          onSubmit={handleSubmit}
          people={people}
        />
      </DialogContent>
    </Dialog>
  );
}