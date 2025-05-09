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

interface AddPersonActivityDialogProps {
  personId: number;
  salespersonId: number;
  trigger?: React.ReactNode;
  onActivityAdded?: () => void;
}

export default function AddPersonActivityDialog({
  personId,
  salespersonId,
  trigger,
  onActivityAdded,
}: AddPersonActivityDialogProps) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = async (data: any) => {
    try {
      await apiRequest("POST", "/api/activities", {
        ...data,
        personId: personId // Ensure personId is set
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: [`/api/people/${personId}/activities`] });
      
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
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Add New Activity</DialogTitle>
          <DialogDescription>
            Record a new activity for this contact. Fill out the form below to add details.
          </DialogDescription>
        </DialogHeader>
        <ActivityForm
          personId={personId}
          salespersonId={salespersonId}
          onSubmit={handleSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}