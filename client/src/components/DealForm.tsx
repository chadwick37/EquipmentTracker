import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { useQuery } from "@tanstack/react-query";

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
}

interface DealPerson {
  personId: number;
  dealId: number;
  isPrimary: boolean;
}

interface Person {
  id: number;
  company: string;
  contactName: string;
}

interface LeadSource {
  id: number;
  name: string;
}

export default function DealForm({ deal, onSubmit, salespersons }: DealFormProps) {
  const { data: people = [] } = useQuery<Person[]>({ queryKey: ["/api/people"] });
  const { data: leadSources = [] } = useQuery<LeadSource[]>({ queryKey: ["/api/lead-sources"] });
  const { data: dealPeople = [] } = useQuery<DealPerson[]>(
    deal ? { 
      queryKey: ["/api/deals", deal.id, "people"],
      enabled: !!deal?.id
    } : { 
      queryKey: ["skip-query"],
      enabled: false
    }
  );
  
  // Extract the selected people IDs from the dealPeople data
  const selectedPeopleIds = dealPeople.map(dp => dp.personId);
  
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
          sourceId: undefined,
          amount: "",
          product: "",
          stage: "Lead",
          type: "Equipment",
          notes: "",
          assignedTo: salespersons?.[0]?.id,
          people: []
        },
  });

  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    // Convert amount string to number
    const formattedData = {
      ...values,
      amount: values.amount ? parseFloat(values.amount as unknown as string) : null,
    };
    
    onSubmit(formattedData);
  };

  return (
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
              name="people"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Associated People*</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      const currentValues = field.value || [];
                      const valueNum = parseInt(value);
                      
                      // If already selected, remove it; otherwise add it
                      if (currentValues.includes(valueNum)) {
                        field.onChange(currentValues.filter(v => v !== valueNum));
                      } else {
                        field.onChange([...currentValues, valueNum]);
                      }
                    }}
                    defaultValue=""
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={field.value?.length ? `${field.value.length} people selected` : "Select people"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {people.map((person) => (
                        <SelectItem 
                          key={person.id} 
                          value={person.id.toString()}
                          className={field.value?.includes(person.id) ? "bg-primary/10" : ""}
                        >
                          {person.company} - {person.contactName}
                          {field.value?.includes(person.id) && " ✓"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-muted-foreground mt-1">
                    {field.value?.length 
                      ? `Selected: ${field.value.length} ${field.value.length === 1 ? 'person' : 'people'}`
                      : 'No people selected'}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="assignedTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign To</FormLabel>
                  <Select 
                    onValueChange={(value) => field.onChange(parseInt(value))} 
                    defaultValue={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select salesperson" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {salespersons.map((person) => (
                        <SelectItem key={person.id} value={person.id.toString()}>
                          {person.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
  );
}
