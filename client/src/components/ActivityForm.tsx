import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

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
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  dealId: z.number(),
  personId: z.number().optional(),
  createdBy: z.number(),
  notifyOwner: z.boolean().default(false),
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

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: defaultValues?.type || "Note",
      title: defaultValues?.title || "",
      description: defaultValues?.description || "",
      dealId: dealId,
      personId: personId || defaultValues?.personId,
      createdBy: salespersonId,
      notifyOwner: defaultValues?.notifyOwner || false,
    },
  });

  const handleSubmit = (values: FormValues) => {
    onSubmit(values);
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

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Activity title" {...field} />
                </FormControl>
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

        <div className="flex justify-end gap-2">
          <Button type="submit">
            Save Activity
          </Button>
        </div>
      </form>
    </Form>
  );
}