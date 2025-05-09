import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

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
  dealId: z.number().optional(), // Make dealId optional
  personId: z.number().optional(),
  createdBy: z.number(),
  emailSubject: z.string().optional(),
  notifyOwner: z.boolean().default(false),
  notifyOthers: z.boolean().default(false),
  notifyUsers: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ActivityFormProps {
  dealId?: number; // Make dealId optional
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
  
  // For user notification selections
  const [userSelections, setUserSelections] = useState<{[key: number]: boolean}>({});
  const [filterText, setFilterText] = useState('');
  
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
      emailSubject: defaultValues?.emailSubject || "",
      notifyOwner: defaultValues?.notifyOwner || false,
      notifyOthers: defaultValues?.notifyOthers || false,
      notifyUsers: defaultValues?.notifyUsers || "",
    },
  });

  const handleSubmit = (values: FormValues) => {
    // Convert userSelections object to comma-separated string of IDs
    if (showNotifyOthers) {
      const selectedUserIds = Object.entries(userSelections)
        .filter(([_, isSelected]) => isSelected)
        .map(([id]) => id)
        .join(',');
        
      values.notifyUsers = selectedUserIds;
    }
    
    onSubmit(values);
  };

  // Get filtered users based on search text
  const filteredUsers = users.filter(user => {
    if (!filterText) return true;
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const email = user.email.toLowerCase();
    const search = filterText.toLowerCase();
    return fullName.includes(search) || email.includes(search);
  });

  // Helper functions for user selection
  const selectAllUsers = () => {
    const newSelections = {...userSelections};
    filteredUsers.forEach(user => {
      newSelections[user.id] = true;
    });
    setUserSelections(newSelections);
  };

  const deselectAllUsers = () => {
    const newSelections = {...userSelections};
    filteredUsers.forEach(user => {
      newSelections[user.id] = false;
    });
    setUserSelections(newSelections);
  };

  const toggleUser = (userId: number) => {
    setUserSelections(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const activityType = form.watch("type");
  const isEmail = activityType === "Email";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 max-h-[70vh] overflow-auto pr-2">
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
          <>
            <FormField
              control={form.control}
              name="emailSubject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Subject</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter email subject"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Custom subject line for the email
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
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
          </>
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
                      setUserSelections({});
                    }
                  }}
                />
              </FormControl>
            </FormItem>
          )}
        />
        
        {/* Simple user selection UI when notify others is enabled */}
        {showNotifyOthers && (
          <Card className="pt-4">
            <div className="px-6 flex items-center justify-between">
              <Label className="text-sm font-medium">Select users to notify</Label>
              <div className="flex items-center gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={selectAllUsers}
                  className="h-7 px-2 text-xs"
                >
                  Select all
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={deselectAllUsers}
                  className="h-7 px-2 text-xs"
                >
                  Deselect all
                </Button>
              </div>
            </div>
            
            <div className="p-4">
              <Input
                placeholder="Search users..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="mb-4"
              />
              
              <div className="border rounded-md p-3 space-y-2 max-h-48 overflow-y-auto">
                {filteredUsers.length === 0 && (
                  <div className="py-6 text-center text-muted-foreground">
                    No users found
                  </div>
                )}
                
                {filteredUsers.map((user) => (
                  <div 
                    key={user.id}
                    className="flex items-center space-x-2 p-2 hover:bg-muted/50 rounded-md"
                  >
                    <Checkbox 
                      id={`user-${user.id}`}
                      checked={!!userSelections[user.id]}
                      onCheckedChange={() => toggleUser(user.id)}
                    />
                    <Label 
                      htmlFor={`user-${user.id}`}
                      className="flex-1 cursor-pointer flex justify-between"
                    >
                      <span>{user.firstName} {user.lastName}</span>
                      <span className="text-xs text-muted-foreground">{user.email}</span>
                    </Label>
                  </div>
                ))}
              </div>
              
              <div className="mt-4">
                <span className="text-sm font-medium">Selected users: </span>
                <span className="text-sm text-muted-foreground">
                  {Object.entries(userSelections).filter(([_, isSelected]) => isSelected).length} users
                </span>
              </div>
            </div>
          </Card>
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