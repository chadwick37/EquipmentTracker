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
  const { data: leadSources = [], isLoading: isSourcesLoading } = useQuery({
    queryKey: ["/api/lead-sources"],
  });
  
  // Fetch salespersons for assignment dropdown
  const { data: salespersons = [], isLoading: isSalespersonsLoading } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  // Fetch all people for the person selection
  const { data: people = [], isLoading: isPeopleLoading } = useQuery({
    queryKey: ["/api/people"],
  });
  
  const isLoading = isDealLoading || isSourcesLoading || isSalespersonsLoading || isPeopleLoading;
  
  const handleSubmit = async (values: any) => {
    try {
      if (isEditing) {
        await apiRequest("PUT", `/api/deals/${id}`, values);
        
        // Handle people associations
        if (values.people && Array.isArray(values.people)) {
          // Get current associations
          const response = await apiRequest("GET", `/api/deals/${id}/people`);
          const currentDealPeople = response as unknown as any[];
          const currentPeopleIds = currentDealPeople.map((dp: any) => dp.personId);
          
          // Add new associations
          const peopleToAdd = values.people.filter((personId: number) => 
            !currentPeopleIds.includes(personId)
          );
          
          for (const personId of peopleToAdd) {
            await apiRequest("POST", `/api/deals/${id}/people`, { 
              personId, 
              isPrimary: currentDealPeople.length === 0 // First person is primary
            });
          }
          
          // Remove old associations
          const peopleToRemove = currentPeopleIds.filter((personId: number) => 
            !values.people.includes(personId)
          );
          
          for (const personId of peopleToRemove) {
            await apiRequest("DELETE", `/api/deals/${id}/people/${personId}`);
          }
        }
        
        toast({
          title: "Deal updated",
          description: "The deal has been successfully updated.",
        });
      } else {
        // Create new deal
        const response = await apiRequest("POST", "/api/deals", values);
        const newDeal = response as any;
        
        // Add people associations if any
        if (values.people && Array.isArray(values.people) && values.people.length > 0) {
          for (let i = 0; i < values.people.length; i++) {
            await apiRequest("POST", `/api/deals/${newDeal.id}/people`, {
              personId: values.people[i],
              isPrimary: i === 0 // First person is primary
            });
          }
        }
        
        toast({
          title: "Deal added",
          description: "The deal has been successfully added.",
        });
      }
      
      // Invalidate queries and navigate back
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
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
              salespersons={salespersons}
              leadSources={leadSources}
              allPeople={people}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}