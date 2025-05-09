import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, User, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import DealForm from "@/components/DealForm";
import ActivityList from "@/components/ActivityList";
import AddActivityDialog from "@/components/AddActivityDialog";
import PersonSearchDialog from "@/components/PersonSearchDialog";
import { Deal, Activity } from "@shared/schema";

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
  
  // Fetch people associated with this deal
  const { data: dealPeople = [], isLoading: isDealPeopleLoading } = useQuery<any[]>({
    queryKey: isEditing ? [`/api/deals/${id}/people-with-details`] : ["skip-query"],
    enabled: isEditing,
  });
  
  // Fetch activities for this deal
  const { data: activities = [], isLoading: isActivitiesLoading } = useQuery<Activity[]>({
    queryKey: isEditing ? [`/api/deals/${id}/activities`] : ["skip-query"],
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
        // Directly log what we're sending to the server for debugging
        console.log("EDIT DEAL - people from form:", values.people);
        
        // Make sure people property is an array - directly access the values.people property
        // and convert it back from a JSON string if needed
        let peopleIds = [];
        
        if (typeof values.people === 'string') {
          try {
            // Try to parse it as JSON first
            peopleIds = JSON.parse(values.people);
            console.log("Parsed people from JSON string:", peopleIds);
          } catch (e) {
            // If it's a comma-separated string, parse it that way
            peopleIds = values.people.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
            console.log("Parsed people from comma string:", peopleIds);
          }
        } else if (Array.isArray(values.people)) {
          peopleIds = values.people;
          console.log("People already an array:", peopleIds);
        }
        
        // Create fresh deal data without any people property
        const dealData = { ...values };
        delete dealData.people;
        
        // Update the deal (without people data first)
        await apiRequest("PUT", `/api/deals/${id}`, dealData);
        
        // Now manually handle the people associations
        console.log(`Manually updating people for deal ${id}:`, peopleIds);
        
        // Get current associations 
        const response = await apiRequest("GET", `/api/deals/${id}/people`);
        const currentDealPeople = response as unknown as any[];
        const currentPeopleIds = currentDealPeople.map((dp: any) => dp.personId);
        
        console.log("Current people IDs:", currentPeopleIds);
        
        // Add new associations
        const peopleToAdd = peopleIds.filter((personId: number) => 
          !currentPeopleIds.includes(personId)
        );
        
        for (const personId of peopleToAdd) {
          console.log(`Adding person ${personId} to deal ${id}`);
          await apiRequest("POST", `/api/deals/${id}/people`, { 
            personId, 
            isPrimary: currentDealPeople.length === 0 // First person is primary
          });
        }
        
        // Remove old associations
        const peopleToRemove = currentPeopleIds.filter((personId: number) => 
          !peopleIds.includes(personId)
        );
        
        for (const personId of peopleToRemove) {
          console.log(`Removing person ${personId} from deal ${id}`);
          await apiRequest("DELETE", `/api/deals/${id}/people/${personId}`);
        }
        
        toast({
          title: "Deal updated",
          description: "The deal has been successfully updated.",
        });
        
        // Invalidate queries for deals and this deal's data
        queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
        queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}/people-with-details`] });
        queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}/activities`] });
        
      } else {
        // Get people IDs from the form values (but we don't need to include them in the deal creation)
        console.log("New deal submission with form data:", values);
        
        // Create fresh deal data without any people property
        const dealData = { ...values };
        delete dealData.people; // Remove the people array so it doesn't confuse the server
        
        // Create the new deal without people data
        const newDeal = await apiRequest("POST", "/api/deals", dealData);
        console.log("Created new deal with ID:", newDeal.id);
        
        // Access the people array from the DOM - get it directly from the people search component
        // This ensures we're getting the actual selected people
        const selectedPeopleIds = document.querySelector('input[name="people"]')?.value || '[]';
        let peopleIds = [];
        
        try {
          peopleIds = JSON.parse(selectedPeopleIds);
        } catch (e) {
          console.error("Failed to parse people IDs from form:", e);
          // Fallback to comma-separated string parsing
          peopleIds = selectedPeopleIds.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
        }
        
        console.log(`Adding ${peopleIds.length} people to new deal ${newDeal.id}:`, peopleIds);
        
        // Now manually add each person to the deal using direct API calls
        for (let i = 0; i < peopleIds.length; i++) {
          try {
            console.log(`Adding person ${peopleIds[i]} to new deal ${newDeal.id}`);
            await apiRequest("POST", `/api/deals/${newDeal.id}/people`, {
              personId: peopleIds[i],
              isPrimary: i === 0 // First person is primary
            });
          } catch (error) {
            console.error(`Failed to add person ${peopleIds[i]} to deal:`, error);
          }
        }
        
        toast({
          title: "Deal added",
          description: "The deal has been successfully added.",
        });
        
        // Redirect to the new deal's edit page
        setLocation(`/deals/${newDeal.id}`);
        return;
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
      
    } catch (error) {
      console.error("Error handling deal submission:", error);
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'add'} the deal. Please try again.`,
        variant: "destructive",
      });
    }
  };
  
  // New deal case - just show the form
  if (!isEditing) {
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
            Add New Deal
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
  
  // Editing existing deal - show form plus associated people and activities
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
      
      <div className="space-y-6">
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
        
        {/* Associated People Section */}
        {isEditing && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-xl font-semibold text-[#1E293B]">Associated People</CardTitle>
                <p className="text-gray-500 text-sm mt-1">
                  People involved in this deal
                </p>
              </div>
              {deal && (
                <PersonSearchDialog
                  onSelect={async (selectedIds) => {
                    try {
                      console.log("Selected People IDs:", selectedIds);
                      // Get current associations 
                      const response = await apiRequest("GET", `/api/deals/${id}/people`);
                      const currentDealPeople = response as unknown as any[];
                      const currentPeopleIds = currentDealPeople.map((dp: any) => dp.personId);
                      
                      // Add new associations
                      const peopleToAdd = selectedIds.filter((personId: number) => 
                        !currentPeopleIds.includes(personId)
                      );
                      
                      for (const personId of peopleToAdd) {
                        console.log(`Adding person ${personId} to deal ${id}`);
                        await apiRequest("POST", `/api/deals/${id}/people`, { 
                          personId, 
                          isPrimary: currentDealPeople.length === 0 // First person is primary
                        });
                      }
                      
                      // Remove old associations
                      const peopleToRemove = currentPeopleIds.filter((personId: number) => 
                        !selectedIds.includes(personId)
                      );
                      
                      for (const personId of peopleToRemove) {
                        console.log(`Removing person ${personId} from deal ${id}`);
                        await apiRequest("DELETE", `/api/deals/${id}/people/${personId}`);
                      }
                      
                      // Invalidate and refresh the deal people cache
                      queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}/people-with-details`] });
                      
                      toast({
                        title: "Success",
                        description: "Associated people have been updated.",
                      });
                    } catch (error) {
                      console.error("Error updating associated people:", error);
                      toast({
                        title: "Error",
                        description: "Failed to update associated people. Please try again.",
                        variant: "destructive",
                      });
                    }
                  }} 
                  selectedPeople={dealPeople.map((dp: any) => dp.personId)}
                  trigger={
                    <Button variant="outline" size="sm">
                      Manage People
                    </Button>
                  }
                  people={people as any[]}
                />
              )}
            </CardHeader>
            <CardContent>
              {isDealPeopleLoading ? (
                <div className="h-24 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : dealPeople && dealPeople.length > 0 ? (
                <div className="space-y-4 divide-y divide-gray-100">
                  {dealPeople.map((dp: any) => (
                    <div key={dp.personId} className="pt-4 first:pt-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link to={`/people/${dp.personId}`} className="text-lg font-medium hover:text-primary hover:underline flex items-center">
                            {dp.person.contactName}
                            <User className="ml-2 h-4 w-4" />
                          </Link>
                          <div className="flex mt-2 space-x-4">
                            {dp.person.company && (
                              <div className="text-gray-500 text-sm">
                                {dp.person.company}
                              </div>
                            )}
                            {dp.person.email && (
                              <div className="flex items-center text-gray-500 text-sm">
                                <Mail className="h-4 w-4 mr-1" />
                                {dp.person.email}
                              </div>
                            )}
                          </div>
                        </div>
                        {dp.isPrimary && (
                          <div className="text-xs bg-blue-100 text-blue-800 rounded-full px-2 py-0.5">
                            Primary
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-gray-500">
                  No people associated with this deal yet.
                </div>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* Activities Section */}
        {isEditing && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-xl font-semibold text-[#1E293B]">Activities</CardTitle>
                <p className="text-gray-500 text-sm mt-1">
                  Communications and interactions on this deal
                </p>
              </div>
              {deal && (
                <AddActivityDialog
                  dealId={parseInt(id)}
                  salespersonId={deal.assignedTo || 1}
                  people={dealPeople.map((dp: any) => dp.person)}
                />
              )}
            </CardHeader>
            <CardContent>
              {isActivitiesLoading ? (
                <div className="h-24 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : (
                <ActivityList activities={activities} />
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}