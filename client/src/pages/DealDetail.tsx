import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import DealForm from "@/components/DealForm";
import { Deal } from "@shared/schema";

export default function DealDetail() {
  const [, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== undefined;
  const { toast } = useToast();
  
  // Fetch deal data if editing
  const { data: deal, isLoading: isDealLoading } = useQuery<Deal>({
    queryKey: isEditing ? [`/api/deals/${id}`] : ["skip-query"],
    enabled: isEditing,
  });
  
  // Fetch lead sources
  const { data: leadSources = [], isLoading: isSourcesLoading } = useQuery<any[]>({
    queryKey: ["/api/lead-sources"],
  });
  
  // Fetch salespersons for assignment dropdown
  const { data: salespersons = [], isLoading: isSalespersonsLoading } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
  });
  
  // Fetch all people for the person selection
  const { data: people = [], isLoading: isPeopleLoading } = useQuery<any[]>({
    queryKey: ["/api/people"],
  });
  
  const isLoading = isDealLoading || isSourcesLoading || isSalespersonsLoading || isPeopleLoading;
  
  const handleSubmit = async (values: any) => {
    try {
      if (isEditing) {
        // Make sure people property is an array
        const peopleIds = Array.isArray(values.people) ? values.people : [];
        
        // Use the server's built-in people handling by including people in the update
        const dealData = { 
          ...values,
          people: peopleIds  // Keep the people array for server-side processing
        };
        
        // Update the deal (with people data)
        await apiRequest("PUT", `/api/deals/${id}`, dealData);
        
        toast({
          title: "Deal updated",
          description: "The deal has been successfully updated.",
        });
      } else {
        // Make sure people property is an array
        const peopleIds = Array.isArray(values.people) ? values.people : [];
        
        // Include people array in the create request
        const dealData = { 
          ...values,
          people: peopleIds // Keep the people array for server-side processing
        };
        
        // Create the new deal with people data
        await apiRequest("POST", "/api/deals", dealData);
        
        toast({
          title: "Deal added",
          description: "The deal has been successfully added.",
        });
      }
      
      // Invalidate queries for deals and dashboard stats
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
      
      // Invalidate any person's deals queries that might be affected by this deal
      if (values.people && Array.isArray(values.people)) {
        values.people.forEach((personId: number) => {
          queryClient.invalidateQueries({ queryKey: [`/api/people/${personId}/deals`] });
        });
      }
      
      setLocation("/deals");
    } catch (error) {
      console.error("Error handling deal submission:", error);
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'add'} the deal. Please try again.`,
        variant: "destructive",
      });
    }
  };
  
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Button 
          variant="outline" 
          size="icon"
          onClick={() => setLocation("/deals")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold text-[#1E293B]">
          {isEditing ? 'Edit Deal' : 'Add New Deal'}
        </h1>
      </div>
      
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="h-96 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : (
            <DealForm
              deal={deal}
              onSubmit={handleSubmit}
              salespersons={salespersons as any[]}
              leadSources={leadSources as any[]}
              allPeople={people as any[]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}