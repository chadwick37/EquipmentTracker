import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronLeft, FileEdit, DollarSign, CalendarDays, Mail, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import PersonForm from "@/components/PersonForm";
import { Person, Deal, Activity } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate, getStageBackgroundColor } from "@/lib/utils";
import { Link } from "wouter";
import EmailList from "@/components/EmailList";
import ActivityList from "@/components/ActivityList";
import AddPersonActivityDialog from "@/components/AddPersonActivityDialog";
import AddDealFromPersonDialog from "@/components/AddDealFromPersonDialog";

export default function PersonDetail() {
  const [, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== undefined;
  const { toast } = useToast();
  
  // Fetch person data if editing
  const { data: person, isLoading: isPersonLoading } = useQuery<Person>({
    queryKey: isEditing ? [`/api/people/${id}`] : ["skip-query"],
    enabled: isEditing,
  });
  
  // Fetch salespersons for assignment dropdown
  const { data: salespersons = [], isLoading: isSalespersonsLoading } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
  });
  
  // Fetch deals associated with this person (where the person is included in deal-people)
  const { data: personDeals = [], isLoading: isDealsLoading } = useQuery<Deal[]>({
    queryKey: isEditing ? [`/api/people/${id}/deals`] : ["skip-deals-query"],
    enabled: isEditing,
  });
  
  // Fetch activities associated with this person
  const { data: activities = [], isLoading: isActivitiesLoading } = useQuery<Activity[]>({
    queryKey: isEditing ? [`/api/people/${id}/activities`] : ["skip-activities-query"],
    enabled: isEditing,
  });
  
  const isLoading = isPersonLoading || isSalespersonsLoading || isDealsLoading || isActivitiesLoading;
  
  const handleSubmit = async (values: any) => {
    try {
      if (isEditing) {
        // Check for duplicate email if editing
        if (values.email) {
          try {
            const response = await apiRequest("GET", "/api/people");
            const people = Array.isArray(response) ? response : [];
            const existingPerson = people.find((p: any) => 
              p.email === values.email && p.id !== parseInt(id));
            
            if (existingPerson) {
              toast({
                title: "Duplicate email",
                description: "A person with this email address already exists.",
                variant: "destructive",
              });
              return;
            }
          } catch (error) {
            console.error("Error checking for duplicate email:", error);
          }
        }
        
        await apiRequest("PUT", `/api/people/${id}`, values);
        toast({
          title: "Person updated",
          description: "The person has been successfully updated.",
        });
      } else {
        // Check for duplicate email if creating
        if (values.email) {
          try {
            const response = await apiRequest("GET", "/api/people");
            const people = Array.isArray(response) ? response : [];
            const existingPerson = people.find((p: any) => p.email === values.email);
            
            if (existingPerson) {
              toast({
                title: "Duplicate email",
                description: "A person with this email address already exists.",
                variant: "destructive",
              });
              return;
            }
          } catch (error) {
            console.error("Error checking for duplicate email:", error);
          }
        }
        
        await apiRequest("POST", "/api/people", values);
        toast({
          title: "Person added",
          description: "The person has been successfully added.",
        });
      }
      
      // Invalidate queries for people and this person's deals
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salespersons"] });
      
      if (isEditing) {
        // Make sure to invalidate the deals for this person if we're editing
        queryClient.invalidateQueries({ queryKey: [`/api/people/${id}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/people/${id}/deals`] });
        queryClient.invalidateQueries({ queryKey: [`/api/people/${id}/activities`] });
        // Stay on the current person's page instead of redirecting
      } else {
        // Only redirect to people list when creating a new person
        setLocation("/people");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'add'} the person. Please try again.`,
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
          onClick={() => setLocation("/people")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold text-[#1E293B]">
          {isEditing ? 'Edit Person' : 'Add New Person'}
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
              <PersonForm
                person={person}
                onSubmit={handleSubmit}
                salespersons={salespersons as any[]}
              />
            )}
          </CardContent>
        </Card>
        
        {/* Associated Deals Section - Only show if editing */}
        {isEditing && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-xl font-semibold text-[#1E293B]">Associated Deals</CardTitle>
                <p className="text-gray-500 text-sm mt-1">
                  Deals this person is involved with
                </p>
              </div>
              {person && (
                <AddDealFromPersonDialog person={person} />
              )}
            </CardHeader>
            <CardContent>
              {isDealsLoading ? (
                <div className="h-24 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : personDeals && personDeals.length > 0 ? (
                <div className="space-y-4 divide-y divide-gray-100">
                  {personDeals.map((deal) => (
                    <div key={deal.id} className="pt-4 first:pt-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link to={`/deals/${deal.id}`} className="text-lg font-medium hover:text-primary hover:underline flex items-center">
                            {deal.title}
                            <FileEdit className="ml-2 h-4 w-4" />
                          </Link>
                          <div className="flex mt-2 space-x-4">
                            <div className="flex items-center text-gray-500 text-sm">
                              <DollarSign className="h-4 w-4 mr-1" />
                              {formatCurrency(deal.amount)}
                            </div>
                            <div className="flex items-center text-gray-500 text-sm">
                              <CalendarDays className="h-4 w-4 mr-1" />
                              {formatDate(deal.createdAt)}
                            </div>
                          </div>
                        </div>
                        <Badge 
                          className="font-normal"
                          style={{ backgroundColor: getStageBackgroundColor(deal.stage) }}
                        >
                          {deal.stage}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-gray-500">
                  No deals associated with this person yet.
                </div>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* Email Section - Only show if editing and the person has an email */}
        {isEditing && person?.email && (
          <EmailList 
            personId={parseInt(id)} 
            dealId={personDeals && personDeals.length > 0 ? personDeals[0].id : undefined} // Use the first deal if available
            personEmail={person.email}
            personName={person.contactName}
          />
        )}
        
        {/* Activities Section - Only show if editing */}
        {isEditing && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-xl font-semibold text-[#1E293B]">Activities</CardTitle>
                <p className="text-gray-500 text-sm mt-1">
                  Records of interactions with this contact
                </p>
              </div>
              {person && (
                <AddPersonActivityDialog
                  personId={parseInt(id)}
                  salespersonId={person.assignedTo || 1}
                />
              )}
            </CardHeader>
            <CardContent>
              {isActivitiesLoading ? (
                <div className="h-24 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : (
                <ScrollArea className={activities.length > 5 ? "h-96" : ""}>
                  <div className="pr-4">
                    <ActivityList activities={activities} showDealInfo={true} />
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}