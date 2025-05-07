import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PersonForm } from "@/components/PersonForm";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function PersonEdit() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [personId, setPersonId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Extract the person ID from the URL path
  useEffect(() => {
    const pathParts = window.location.pathname.split('/');
    const idStr = pathParts[2]; // URL format should be /people/123/edit
    if (idStr && !isNaN(parseInt(idStr))) {
      setPersonId(parseInt(idStr));
    }
    setIsLoading(false);
  }, []);

  // Fetch person data
  const { data: person, isLoading: personLoading } = useQuery({
    queryKey: ['/api/people', personId],
    queryFn: async () => {
      if (!personId) return null;
      const res = await apiRequest('GET', `/api/people/${personId}`);
      return await res.json();
    },
    enabled: !!personId, // Only run the query if we have a personId
  });

  // Fetch salespersons for assignment dropdown
  const { data: salespersons } = useQuery({
    queryKey: ['/api/salespersons'],
    enabled: !!user,
  });

  // Update person mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!personId) throw new Error("No person ID available");
      const res = await apiRequest('PUT', `/api/people/${personId}`, data);
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Person updated",
        description: `Successfully updated ${data.contactName}`,
      });
      // Navigate back to the referrer or people list
      const referrer = document.referrer || '/people';
      window.location.href = referrer;
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating person",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (values: any) => {
    updateMutation.mutate(values);
  };

  const goBack = () => {
    // Navigate back or to people list
    window.history.back();
  };

  if (isLoading || personLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!personId || !person) {
    return (
      <div className="p-4">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Person not found or invalid ID.</p>
            <Button className="mt-4" onClick={goBack}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Card>
        <CardHeader className="flex flex-row items-center">
          <Button 
            variant="ghost" 
            className="mr-4"
            onClick={goBack}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <CardTitle>Edit Person</CardTitle>
        </CardHeader>
        <CardContent>
          <PersonForm
            defaultValues={person}
            onSubmit={handleSubmit}
            isSubmitting={updateMutation.isPending}
            salespersons={salespersons || []}
            submitText="Update Person"
          />
        </CardContent>
      </Card>
    </div>
  );
}