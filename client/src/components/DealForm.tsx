import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { insertDealSchema } from "@shared/schema";
import { dealStages, businessTypes } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import PersonSearchDialog from "@/components/PersonSearchDialog";
import PersonCard from "@/components/PersonCard";
import { UserPlus, Users } from "lucide-react";

// Extend the schema with validation
const formSchema = insertDealSchema.extend({
  title: z.string().min(2, { message: "Deal title is required" }),
  product: z.string().min(2, { message: "Product name is required" }),
  amount: z.string().transform((val) => (val === "" ? null : parseFloat(val))).optional(),
  sourceId: z.number({ required_error: "Lead source is required" }),
  people: z.array(z.number()).min(1, { message: "At least one person must be selected" }),
  notes: z.string().optional().or(z.literal('')),
});

interface DealFormProps {
  deal?: any;
  onSubmit: (data: any) => void;
  salespersons: any[];
  leadSources: any[];
  allPeople: Person[];
}

interface DealPerson {
  personId: number;
  dealId: number;
  isPrimary: boolean;
  person?: Person;
}

interface Person {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  status: string;
  type: string;
}

interface LeadSource {
  id: number;
  name: string;
}

export default function DealForm({ deal, onSubmit, salespersons, leadSources, allPeople }: DealFormProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  // Direct fetch approach for deal people
  const [dealPeopleDetails, setDealPeopleDetails] = useState<Array<DealPerson & { person: Person }>>([]);
  const [isLoadingDealPeople, setIsLoadingDealPeople] = useState(false);
  
  // Fetch deal people directly to ensure we get the most up-to-date data
  useEffect(() => {
    if (deal?.id) {
      setIsLoadingDealPeople(true);
      fetch(`/api/deals/${deal.id}/people-with-details`)
        .then(res => res.json())
        .then(data => {
          console.log("API direct fetch result:", data);
          if (Array.isArray(data)) {
            setDealPeopleDetails(data);
            
            // Update selected people IDs
            const peopleIds = data.map((dp: DealPerson) => dp.personId);
            console.log("Setting selectedPeopleIds from API fetch:", peopleIds);
            setSelectedPeopleIds(peopleIds);
          } else {
            console.error("Unexpected data format:", data);
            setDealPeopleDetails([]);
            setSelectedPeopleIds([]);
          }
          setIsLoadingDealPeople(false);
        })
        .catch(err => {
          console.error("Error fetching deal people:", err);
          setDealPeopleDetails([]);
          setSelectedPeopleIds([]);
          setIsLoadingDealPeople(false);
        });
    }
  }, [deal?.id]);
  
  // Extract the selected people IDs from the dealPeople data
  const [selectedPeopleIds, setSelectedPeopleIds] = useState<number[]>([]);
  
  // Set primary person mutation
  const setPrimaryMutation = useMutation({
    mutationFn: async (personId: number) => {
      if (!deal?.id) return null;
      return await apiRequest(`/api/deals/${deal.id}/people/${personId}/set-primary`, "POST");
    },
    onSuccess: () => {
      if (deal?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/deals", deal.id, "people-with-details"] });
      }
    }
  });
  
  // Remove this useEffect since we're now handling it in the onSuccess callback
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: deal 
      ? { 
          ...deal, 
          amount: deal.amount?.toString(),
          people: selectedPeopleIds
        } 
      : {
          title: "",
          sourceId: leadSources?.[0]?.id,
          amount: "",
          product: "",
          stage: "Lead",
          type: "Equipment",
          notes: "",
          assignedTo: user?.salespersonId || undefined,
          people: []
        },
  });

  // Update form values when selectedPeopleIds changes
  useEffect(() => {
    form.setValue("people", selectedPeopleIds);
  }, [selectedPeopleIds, form]);
  
  // Ensure the form validation recognizes the people array
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "people" && Array.isArray(value.people)) {
        console.log("Form people value changed:", value.people);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    // Convert amount string to number and ensure people array is passed correctly
    const formattedData = {
      ...values,
      amount: values.amount ? parseFloat(values.amount as unknown as string) : null,
      people: selectedPeopleIds, // Explicitly use the current value of selectedPeopleIds
    };
    
    console.log("Submitting deal with data:", formattedData);
    onSubmit(formattedData);
  };

  // Update people relationship with direct API calls (completely bypassing the form)
  const handleUpdatePeople = async (selectedIds: number[]) => {
    console.log("DealForm - handleUpdatePeople called with:", selectedIds);
    
    // Update our local state for UI display
    setSelectedPeopleIds(selectedIds);
    
    // If this is for an existing deal, directly update the server
    // without going through the form submission
    if (deal?.id) {
      try {
        console.log(`DIRECT API APPROACH: Updating people for deal ${deal.id}`, selectedIds);
        
        // Get current associations to know what to add/remove
        const response = await fetch(`/api/deals/${deal.id}/people`);
        const currentDealPeople = await response.json();
        const currentPeopleIds = currentDealPeople.map((dp: any) => dp.personId);
        
        console.log("Current people IDs:", currentPeopleIds);
        
        // Find people to remove
        const peopleToRemove = currentPeopleIds.filter(id => !selectedIds.includes(id));
        
        // Remove people no longer in the selection
        for (const personId of peopleToRemove) {
          console.log(`Directly removing person ${personId} from deal ${deal.id}`);
          await fetch(`/api/deals/${deal.id}/people/${personId}`, { 
            method: 'DELETE'
          });
        }
        
        // Add newly selected people
        const peopleToAdd = selectedIds.filter(id => !currentPeopleIds.includes(id));
        
        for (const personId of peopleToAdd) {
          console.log(`Directly adding person ${personId} to deal ${deal.id}`);
          await fetch(`/api/deals/${deal.id}/people`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              personId,
              isPrimary: currentDealPeople.length === 0 // First person is primary
            })
          });
        }
        
        // Success!
        console.log("Successfully updated people associations");
      } catch (error) {
        console.error("Error directly updating people associations:", error);
      }
    }
    
    // For new deals, we'll store the ids in a ref and use them after creation
    else {
      console.log("This is a new deal - will associate people after creation");
    }
    
    // Debug log about associated people
    setTimeout(() => {
      const updatedAssociatedPeople = allPeople.filter(person => selectedIds.includes(person.id));
      console.log("Updated associated people:", updatedAssociatedPeople);
    }, 0);
  };

  const handleSetPrimary = (personId: number) => {
    if (deal?.id) {
      setPrimaryMutation.mutate(personId);
    }
  };

  // Get the full person data for the associated people
  const associatedPeople = Array.isArray(allPeople) && allPeople.length > 0 ? 
    allPeople.filter(person => person && selectedPeopleIds.includes(person.id)) : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#1E293B]">
                {deal ? 'Edit Deal' : 'Add New Deal'}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Title*</FormLabel>
                      <FormControl>
                        <Input placeholder="Deal title" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="product"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product/Service*</FormLabel>
                      <FormControl>
                        <Input placeholder="Product or service name" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Value</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="Deal value" 
                          {...field}
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="stage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Stage</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select deal stage" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {dealStages.map((stage) => (
                            <SelectItem key={stage.value} value={stage.value}>
                              {stage.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select business type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {businessTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="sourceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lead Source*</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        defaultValue={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select lead source" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {leadSources.map((source) => (
                            <SelectItem key={source.id} value={source.id.toString()}>
                              {source.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="assignedTo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assign to Salesperson</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        defaultValue={field.value?.toString() || user?.salespersonId?.toString() || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select salesperson" />
                          </SelectTrigger>
                        </FormControl>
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
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Hidden field for people */}
                <FormField
                  control={form.control}
                  name="people"
                  render={({ field }) => (
                    <FormItem className="hidden">
                      <FormControl>
                        <Input 
                          type="hidden" 
                          {...field} 
                          // Don't convert array to string - let it be handled by the form's JSON serialization
                          value={Array.isArray(field.value) ? JSON.stringify(field.value) : '[]'} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional information about this deal" 
                        className="h-20" 
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button type="submit" variant="default">
                {deal ? 'Save Changes' : 'Add Deal'}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      <div className="lg:col-span-1">
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-medium">People</h3>
            </div>
            
            <div className="z-10">
              <PersonSearchDialog 
                selectedPeople={selectedPeopleIds} 
                onSelect={handleUpdatePeople} 
                people={allPeople}
                trigger={
                  <Button variant="outline" size="sm" className="whitespace-nowrap">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add Person
                  </Button>
                }
              />
            </div>
          </div>

          {isLoadingDealPeople ? (
            <div className="bg-slate-50 rounded-lg p-6 text-center text-muted-foreground border">
              <div className="animate-pulse flex flex-col items-center">
                <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p>Loading associated people...</p>
              </div>
            </div>
          ) : selectedPeopleIds.length === 0 ? (
            <div className="bg-slate-50 rounded-lg p-6 text-center text-muted-foreground border border-dashed">
              <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p>No people associated with this deal yet.</p>
              <p className="text-sm mt-1">Use the "Add Person" button to associate people.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Use associated people with enhanced handling */}
              {selectedPeopleIds.length > 0 && 
                associatedPeople.map((person) => {
                  // Skip if person data is missing
                  if (!person?.id) return null;
                  
                  // Check if this person has primary status in dealPeopleDetails
                  const isPrimary = dealPeopleDetails.some(
                    dp => dp.personId === person.id && dp.isPrimary
                  );
                  
                  return (
                    <PersonCard 
                      key={`person-${person.id}`}
                      person={person}
                      isPrimary={isPrimary}
                      removable={true}
                      onSetAsPrimary={
                        !isPrimary && deal?.id
                          ? () => handleSetPrimary(person.id)
                          : undefined
                      }
                      onRemove={() => {
                        // Remove this person from the selected people
                        const newSelectedIds = selectedPeopleIds.filter(id => id !== person.id);
                        handleUpdatePeople(newSelectedIds);
                      }}
                    />
                  );
                })
              }
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
