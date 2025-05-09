import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Form schema
const companyFormSchema = z.object({
  name: z.string().min(2, "Company name is required"),
  industry: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  logoUrl: z.string().optional(),
  facebookUrl: z.string().optional(),
  instagramUrl: z.string().optional(),
  linkedinUrl: z.string().optional(),
  supportEmail: z.string().email("Please enter a valid email").optional().or(z.literal("")),
});

type CompanyFormValues = z.infer<typeof companyFormSchema>;

export default function CompanySettingsForm() {
  const { toast } = useToast();
  
  // Fetch company settings
  const { data: companyData, isLoading: isLoadingSettings } = useQuery({
    queryKey: ["/api/company"],
  });

  // Form setup
  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      name: "",
      industry: "",
      address: "",
      phone: "",
      website: "",
      logoUrl: "",
      facebookUrl: "",
      instagramUrl: "",
      linkedinUrl: "",
      supportEmail: "",
    },
  });

  // Update form values when data is fetched
  useEffect(() => {
    if (companyData) {
      form.reset({
        name: companyData.name || "BRIM Equipment Dealership",
        industry: companyData.industry || "Agricultural & Construction Equipment",
        address: companyData.address || "",
        phone: companyData.phone || "",
        website: companyData.website || "",
        logoUrl: companyData.logoUrl || "",
        facebookUrl: companyData.facebookUrl || "",
        instagramUrl: companyData.instagramUrl || "",
        linkedinUrl: companyData.linkedinUrl || "",
        supportEmail: companyData.supportEmail || "",
      });
    }
  }, [companyData, form]);

  // Save company settings mutation
  const saveCompanySettings = useMutation({
    mutationFn: async (data: CompanyFormValues) => {
      const response = await apiRequest("PUT", "/api/company", data);
      // Check if response is OK before returning parsed JSON
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save company settings");
      }
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      toast({
        title: "Company settings updated",
        description: "Your company information has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save",
        description: error.message || "There was a problem saving your company information.",
        variant: "destructive",
      });
    },
  });

  // Form submission handler
  const onSubmit = (data: CompanyFormValues) => {
    saveCompanySettings.mutate(data);
  };

  if (isLoadingSettings) {
    return (
      <div className="flex items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company Name</FormLabel>
              <FormControl>
                <Input placeholder="Your company name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="industry"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Industry</FormLabel>
              <FormControl>
                <Input placeholder="Your industry" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea placeholder="Company address" className="h-20" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="Company phone number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input placeholder="Company website" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="logoUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company Logo URL</FormLabel>
              <FormControl>
                <Input placeholder="URL to company logo" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="border p-4 rounded-md space-y-4">
          <h3 className="font-medium text-base">Social Media & Contact</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="facebookUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Facebook Page URL</FormLabel>
                  <FormControl>
                    <Input placeholder="Facebook page URL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="instagramUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instagram URL</FormLabel>
                  <FormControl>
                    <Input placeholder="Instagram profile URL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="linkedinUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LinkedIn URL</FormLabel>
                  <FormControl>
                    <Input placeholder="LinkedIn company URL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="supportEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Support Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="support@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <Button type="submit" disabled={saveCompanySettings.isPending} className="w-full md:w-auto">
          {saveCompanySettings.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Company Information"
          )}
        </Button>
      </form>
    </Form>
  );
}