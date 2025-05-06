import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import PersonForm from "@/components/PersonForm";
import { Person } from "@shared/schema";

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
  const { data: salespersons = [], isLoading: isSalespersonsLoading } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const isLoading = isPersonLoading || isSalespersonsLoading;
  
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
      
      // Invalidate queries and navigate back
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      setLocation("/people");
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
              salespersons={salespersons}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}