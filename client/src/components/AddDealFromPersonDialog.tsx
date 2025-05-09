import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { dealStages, businessTypes } from "@/lib/constants";
import { useAuth } from "@/hooks/use-auth";

interface Person {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  status: string;
  type: string;
}

interface AddDealFromPersonDialogProps {
  person: Person;
}

export default function AddDealFromPersonDialog({ person }: AddDealFromPersonDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Form state
  const [dealData, setDealData] = useState({
    title: person.contactName, // Default to the person's name
    product: "",
    amount: "",
    stage: "Lead", // Default to Lead
    type: person.type || "Equipment", // Use person's type or default to Equipment
    sourceId: 1, // Default source ID
    notes: "",
    assignedTo: user?.id || null,
  });
  
  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setDealData(prev => ({ ...prev, [name]: value }));
  };
  
  // Handle select changes
  const handleSelectChange = (name: string, value: string) => {
    setDealData(prev => ({ 
      ...prev, 
      [name]: name === "sourceId" || name === "assignedTo" 
        ? parseInt(value, 10)
        : value 
    }));
  };
  
  // Fetch lead sources
  const { data: leadSources = [] } = useQuery<any[]>({
    queryKey: ["/api/lead-sources"],
  });
  
  // Fetch salespersons
  const { data: salespersons = [] } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
  });
  
  // Create the deal when the form is submitted
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Format data for submission
      const formattedData = {
        ...dealData,
        amount: dealData.amount ? parseFloat(dealData.amount) : null,
      };
      
      // Create the deal
      const response = await apiRequest("POST", "/api/deals", formattedData);
      // The response is the actual deal object
      const newDeal = response as any;
      
      console.log("Created new deal:", newDeal);
      
      if (!newDeal || !newDeal.id) {
        throw new Error("Failed to create deal. Server didn't return a valid deal ID.");
      }
      
      // Associate the person with the deal
      console.log(`Associating person ${person.id} with deal ${newDeal.id}`);
      await apiRequest("POST", `/api/deals/${newDeal.id}/people`, {
        personId: person.id,
        isPrimary: true
      });
      
      console.log("Associated person with deal:", person.id, newDeal.id);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: [`/api/people/${person.id}/deals`] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
      
      toast({
        title: "Deal created",
        description: `Deal "${dealData.title}" has been successfully created.`,
      });
      
      // Close the dialog
      setOpen(false);
      
      // Reset form
      setDealData({
        title: person.contactName,
        product: "",
        amount: "",
        stage: "Lead",
        type: person.type || "Equipment",
        sourceId: 1,
        notes: "",
        assignedTo: user?.id || null,
      });
    } catch (error) {
      console.error("Error creating deal:", error);
      toast({
        title: "Error",
        description: "Failed to create the deal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add Deal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add New Deal for {person.contactName}</DialogTitle>
          <DialogDescription>
            Create a new deal associated with this person. The deal will be automatically linked to {person.contactName}.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Deal Title*</Label>
              <Input
                id="title"
                name="title"
                value={dealData.title}
                onChange={handleInputChange}
                placeholder="Deal title"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="product">Product/Service*</Label>
              <Input
                id="product"
                name="product"
                value={dealData.product}
                onChange={handleInputChange}
                placeholder="Product or service name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="amount">Deal Value</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                value={dealData.amount}
                onChange={handleInputChange}
                placeholder="Deal value"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="stage">Deal Stage</Label>
              <Select
                value={dealData.stage}
                onValueChange={(value) => handleSelectChange("stage", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select deal stage" />
                </SelectTrigger>
                <SelectContent>
                  {dealStages.map((stage: { value: string; label: string }) => (
                    <SelectItem key={stage.value} value={stage.value}>
                      {stage.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="type">Business Type</Label>
              <Select
                value={dealData.type}
                onValueChange={(value) => handleSelectChange("type", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select business type" />
                </SelectTrigger>
                <SelectContent>
                  {businessTypes.map((type: { value: string; label: string }) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="sourceId">Lead Source*</Label>
              <Select
                value={dealData.sourceId?.toString()}
                onValueChange={(value) => handleSelectChange("sourceId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select lead source" />
                </SelectTrigger>
                <SelectContent>
                  {leadSources.map((source: any) => (
                    <SelectItem key={source.id} value={source.id.toString()}>
                      {source.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="assignedTo">Assign to Salesperson</Label>
              <Select
                value={dealData.assignedTo?.toString()}
                onValueChange={(value) => handleSelectChange("assignedTo", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select salesperson" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(salespersons) && salespersons.length > 0 ? (
                    salespersons
                      .filter(s => s.id)
                      .map((s) => (
                        <SelectItem 
                          key={s.id} 
                          value={s.id.toString()}>
                          {s.name}
                        </SelectItem>
                      ))
                  ) : (
                    <SelectItem value="loading" disabled>
                      No salespersons found
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              value={dealData.notes}
              onChange={handleInputChange}
              placeholder="Additional information about this deal"
              className="h-20"
            />
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Deal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}