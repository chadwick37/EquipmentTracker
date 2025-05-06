import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Info, MessageSquare, FileEdit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import DealForm from "@/components/DealForm";
import ActivityList from "@/components/ActivityList";
import AddActivityDialog from "@/components/AddActivityDialog";
import { Deal } from "@shared/schema";
import { useState } from "react";

export default function DealDetail() {
  const [, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== undefined;
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>(isEditing ? "details" : "edit");
  
  // Fetch deal data if editing
  const { data: deal, isLoading: isDealLoading } = useQuery<Deal>({
    queryKey: isEditing ? [`/api/deals/${id}`] : ["skip-query"],
    enabled: isEditing,
  });
  
  // Fetch deal people 
  const { data: dealPeople = [], isLoading: isDealPeopleLoading } = useQuery<any[]>({
    queryKey: isEditing ? [`/api/deals/${id}/people-with-details`] : ["skip-query"],
    enabled: isEditing,
  });
  
  // Fetch activities for this deal
  const { data: activities = [], isLoading: isActivitiesLoading } = useQuery<any[]>({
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
  
  // Get assigned salesperson info
  const assignedSalesperson = deal?.assignedTo 
    ? salespersons.find((s: any) => s.id === deal.assignedTo) 
    : null;
  
  const isLoading = isDealLoading || isSourcesLoading || isSalespersonsLoading || isPeopleLoading;
  
  const handleSubmit = async (values: any) => {
    try {
      if (isEditing) {
        // Extract people IDs from values for separate processing
        const peopleIds = Array.isArray(values.people) ? values.people : [];
        
        // Make a copy of values without the people property
        const dealData = { ...values };
        delete dealData.people;
        
        // Update the deal (without people data)
        await apiRequest("PUT", `/api/deals/${id}`, dealData);
        
        // Now handle people associations
        if (peopleIds.length > 0) {
          try {
            // Get current associations 
            const response = await apiRequest("GET", `/api/deals/${id}/people`);
            const currentDealPeople = response as unknown as any[];
            const currentPeopleIds = currentDealPeople.map((dp: any) => dp.personId);
            
            console.log("Updating people for deal:", id, "with people:", peopleIds);
            console.log("Existing people IDs:", currentPeopleIds);
            
            // Add new associations
            const peopleToAdd = peopleIds.filter((personId: number) => 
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
              !peopleIds.includes(personId)
            );
            
            for (const personId of peopleToRemove) {
              await apiRequest("DELETE", `/api/deals/${id}/people/${personId}`);
              // Also invalidate this person's deals query to keep UI in sync
              queryClient.invalidateQueries({ queryKey: [`/api/people/${personId}/deals`] });
            }
          } catch (peopleError) {
            console.error("Error handling people associations:", peopleError);
          }
        }
        
        toast({
          title: "Deal updated",
          description: "The deal has been successfully updated.",
        });
        
        // Switch to details tab after update
        setActiveTab("details");
        
      } else {
        // Extract people IDs from values for separate processing
        const peopleIds = Array.isArray(values.people) ? values.people : [];
        
        // Make a copy of values without the people property
        const dealData = { ...values };
        delete dealData.people;
        
        // Create new deal with people attached
        await apiRequest("POST", "/api/deals", {
          ...dealData,
          people: peopleIds
        });
        
        toast({
          title: "Deal added",
          description: "The deal has been successfully added.",
        });
        
        // Redirect to deals list after adding
        setLocation("/deals");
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
      
      // Invalidate the current deal's data
      if (isEditing) {
        queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/deals/${id}/people-with-details`] });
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
  
  if (!isEditing) {
    // If creating a new deal, show only the form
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
  
  // If editing, show tabs for details, activities, and edit form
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
          {deal?.title || "Loading..."}
        </h1>
        
        {!isLoading && (
          <div className="ml-auto">
            <AddActivityDialog 
              dealId={parseInt(id)}
              salespersonId={deal?.assignedTo || 1}
              people={dealPeople.map((dp: any) => dp.person)}
            />
          </div>
        )}
      </div>
      
      {isLoading ? (
        <div className="h-96 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details" className="flex items-center gap-1">
              <Info className="h-4 w-4" /> Details
            </TabsTrigger>
            <TabsTrigger value="activities" className="flex items-center gap-1">
              <MessageSquare className="h-4 w-4" /> Activities
            </TabsTrigger>
            <TabsTrigger value="edit" className="flex items-center gap-1">
              <FileEdit className="h-4 w-4" /> Edit
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="details" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Deal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Title</h3>
                    <p className="text-base">{deal?.title}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Amount</h3>
                    <p className="text-base">${deal?.amount?.toLocaleString() || 0}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Stage</h3>
                    <p className="text-base">{deal?.stage}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Assigned To</h3>
                    <p className="text-base">{assignedSalesperson?.name || "Unassigned"}</p>
                  </div>
                </div>
                
                {deal?.notes && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
                    <p className="text-base whitespace-pre-wrap">{deal.notes}</p>
                  </div>
                )}
                
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Contacts</h3>
                  {dealPeople.length > 0 ? (
                    <ul className="space-y-2">
                      {dealPeople.map((dp: any) => (
                        <li key={dp.personId} className="flex items-center gap-2">
                          <span className="text-base">
                            {dp.person.contactName} {dp.person.company ? `(${dp.person.company})` : ""}
                          </span>
                          {dp.isPrimary && (
                            <span className="text-xs bg-blue-100 text-blue-800 rounded-full px-2 py-0.5">
                              Primary
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No contacts associated with this deal.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="activities" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Activity History</CardTitle>
              </CardHeader>
              <CardContent>
                {isActivitiesLoading ? (
                  <div className="h-48 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <ActivityList activities={activities} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="edit">
            <Card>
              <CardContent className="pt-6">
                <DealForm
                  deal={deal}
                  onSubmit={handleSubmit}
                  salespersons={salespersons as any[]}
                  leadSources={leadSources as any[]}
                  allPeople={people as any[]}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}