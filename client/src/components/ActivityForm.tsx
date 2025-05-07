import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X, Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { 
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandInput, 
  CommandItem,
  CommandList
} from "@/components/ui/command";

const activityTypes = [
  'Appointment',
  'Cold Call',
  'Phone Call',
  'Voicemail',
  'Text Message', 
  'Note',
  'Email'
];

const formSchema = z.object({
  type: z.string(),
  description: z.string().optional(),
  dealId: z.number(),
  personId: z.number().optional(),
  createdBy: z.number(),
  notifyOwner: z.boolean().default(false),
  notifyOthers: z.boolean().default(false),
  notifyUsers: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ActivityFormProps {
  dealId: number;
  salespersonId: number;
  personId?: number;
  onSubmit: (data: FormValues) => void;
  defaultValues?: Partial<FormValues>;
  people?: { id: number; contactName: string; company?: string }[];
}

export default function ActivityForm({
  dealId,
  salespersonId,
  personId,
  onSubmit,
  defaultValues,
  people = [],
}: ActivityFormProps) {
  const [showNotifyOptions, setShowNotifyOptions] = useState(
    defaultValues?.notifyOwner || false
  );
  const [showNotifyOthers, setShowNotifyOthers] = useState(
    defaultValues?.notifyOthers || false
  );
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  
  // Fetch all users for the multi-select
  const { data: users = [] } = useQuery<Array<{id: number, firstName: string, lastName: string, email: string}>>({
    queryKey: ['/api/users/for-notifications'],
    enabled: showNotifyOthers
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: defaultValues?.type || "Note",
      description: defaultValues?.description || "",
      dealId: dealId,
      personId: personId || defaultValues?.personId,
      createdBy: salespersonId,
      notifyOwner: defaultValues?.notifyOwner || false,
      notifyOthers: defaultValues?.notifyOthers || false,
      notifyUsers: defaultValues?.notifyUsers || "",
    },
  });
  
  // Update the notifyUsers field when selections change
  useEffect(() => {
    // Only update if selectedUsers changed and avoid infinite loops
    const currentValue = form.getValues('notifyUsers');
    const newValue = selectedUsers.length > 0 ? selectedUsers.join(',') : '';
    
    // Only update if the value is different to prevent infinite loops
    if (currentValue !== newValue) {
      form.setValue('notifyUsers', newValue);
    }
  }, [selectedUsers]);

  const handleSubmit = (values: FormValues) => {
    onSubmit(values);
  };

  // Helper function to toggle user selection
  const toggleUserSelection = (userId: number) => {
    setSelectedUsers(prevSelected => {
      const isCurrentlySelected = prevSelected.includes(userId);
      if (isCurrentlySelected) {
        return prevSelected.filter(id => id !== userId);
      } else {
        return [...prevSelected, userId];
      }
    });
  };

  const activityType = form.watch("type");
  const isEmail = activityType === "Email";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Activity Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select activity type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {activityTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {people.length > 0 && (
            <FormField
              control={form.control}
              name="personId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Related Contact</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    value={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a contact" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {people.map((person) => (
                        <SelectItem key={person.id} value={person.id.toString()}>
                          {person.contactName} {person.company ? `(${person.company})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Associate this activity with a contact
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter activity details"
                  className="h-32"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {isEmail && (
          <FormField
            control={form.control}
            name="notifyOwner"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Send Email Notification</FormLabel>
                  <FormDescription>
                    Send this email to the contact if they have an email address
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={(checked) => {
                      field.onChange(checked);
                      setShowNotifyOptions(checked);
                    }}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        )}
        
        {/* Notify Others (for all activity types) */}
        <FormField
          control={form.control}
          name="notifyOthers"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Notify Others</FormLabel>
                <FormDescription>
                  Send email notification to other team members
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(checked);
                    setShowNotifyOthers(checked);
                    if (!checked) {
                      setSelectedUsers([]);
                    }
                  }}
                />
              </FormControl>
            </FormItem>
          )}
        />
        
        {/* Multi-select for users when notify others is enabled */}
        {showNotifyOthers && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Select users to notify</span>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedUsers(users.map(u => u.id))}
                  className="h-7 px-2 text-xs"
                >
                  Select all
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedUsers([])}
                  className="h-7 px-2 text-xs"
                >
                  Deselect all
                </Button>
              </div>
            </div>
            
            <div className="border rounded-md">
              <Command className="rounded-lg border shadow-md">
                <CommandInput placeholder="Search users..." />
                <CommandList>
                  <CommandEmpty>No users found.</CommandEmpty>
                  <CommandGroup>
                    {users.map((user) => {
                      const isSelected = selectedUsers.includes(user.id);
                      return (
                        <CommandItem
                          key={user.id}
                          onSelect={() => {
                            // Use a single source of truth for selection toggle
                            toggleUserSelection(user.id);
                          }}
                        >
                          <div className="flex items-center gap-2 w-full">
                            <Checkbox 
                              checked={isSelected}
                              onCheckedChange={() => {
                                // Use the same function for both toggling methods
                                toggleUserSelection(user.id);
                              }}
                            />
                            <span className="flex-1">
                              {user.firstName} {user.lastName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {user.email}
                            </span>
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </div>
            
            <div className="flex flex-wrap gap-2 mt-2">
              {selectedUsers.length > 0 ? (
                selectedUsers.map(userId => {
                  const user = users.find(u => u.id === userId);
                  return user ? (
                    <Badge key={userId} variant="secondary" className="flex items-center gap-1">
                      {user.firstName} {user.lastName}
                      <X 
                        className="h-3 w-3 cursor-pointer" 
                        onClick={() => toggleUserSelection(userId)}
                      />
                    </Badge>
                  ) : null;
                })
              ) : (
                <p className="text-sm text-muted-foreground">No users selected</p>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button type="submit">
            Save Activity
          </Button>
        </div>
      </form>
    </Form>
  );
}