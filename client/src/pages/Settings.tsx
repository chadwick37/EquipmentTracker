import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Salesperson } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useSearch } from "wouter";
import UserManagement from "./UserManagement";
import UserProfile from "@/components/UserProfile";
import ChangePassword from "@/components/ChangePassword";

export default function Settings() {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const search = useSearch();
  
  // Parse query parameters for tab and userId
  const params = new URLSearchParams(search);
  const tabParam = params.get('tab');
  const userIdParam = params.get('userId');
  
  // Default to current user if not specified
  const viewUserId = userIdParam ? parseInt(userIdParam, 10) : user?.id;
  
  // Determine if the current user can edit this profile
  const canEdit = user?.role === "manager" || viewUserId === user?.id;

  const { data: currentUser, isLoading } = useQuery({
    queryKey: ["/api/salespersons/1"],
  });

  const [profile, setProfile] = useState<Partial<Salesperson>>({
    name: "",
    email: "",
    role: "",
    phone: "",
    avatarUrl: ""
  });

  // Update profile form when user data is loaded
  if (currentUser && !profile.name) {
    setProfile({
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role,
      phone: currentUser.phone || "",
      avatarUrl: currentUser.avatarUrl || ""
    });
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      const updatedUser = await apiRequest("PUT", `/api/salespersons/${currentUser.id}`, profile);
      queryClient.invalidateQueries({ queryKey: ["/api/salespersons"] });
      queryClient.invalidateQueries({ queryKey: [`/api/salespersons/${currentUser.id}`] });
      
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: "There was a problem updating your profile.",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Set the initial tab value based on URL parameters
  const [activeTab, setActiveTab] = useState<string>("profile");

  // Initialize tab from URL parameter
  useEffect(() => {
    if (tabParam && ["profile", "notifications", "appearance", "company", "users"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1E293B] mb-6">Settings</h1>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="company">Company</TabsTrigger>
          {user?.role === "manager" && (
            <TabsTrigger value="users">User Management</TabsTrigger>
          )}
        </TabsList>
        
        <TabsContent value="profile">
          <div className="space-y-6">
            {/* User profile component */}
            <UserProfile userId={viewUserId || 0} />
            
            {/* Change password component (only for the current user) */}
            {viewUserId === user?.id && (
              <ChangePassword />
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="notifications">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Notification Preferences</h2>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-[#1E293B]">Email Notifications</h3>
                    <p className="text-sm text-gray-500">Receive email notifications for various activities</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-[#1E293B]">Lead Assignments</h3>
                    <p className="text-sm text-gray-500">Get notified when a lead is assigned to you</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-[#1E293B]">Deal Updates</h3>
                    <p className="text-sm text-gray-500">Receive notifications for deal status changes</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-[#1E293B]">Task Reminders</h3>
                    <p className="text-sm text-gray-500">Get reminders for upcoming and overdue tasks</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-medium text-[#1E293B]">Weekly Reports</h3>
                    <p className="text-sm text-gray-500">Receive weekly performance and activity reports</p>
                  </div>
                  <Switch />
                </div>
                
                <Button>Save Preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="appearance">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Appearance Settings</h2>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-medium text-[#1E293B] mb-3">Theme</h3>
                  <div className="flex space-x-4">
                    <div className="border border-gray-200 rounded-md p-4 flex flex-col items-center cursor-pointer bg-white shadow">
                      <div className="w-16 h-16 bg-[#F8FAFC] border border-gray-200 rounded mb-2 flex items-center justify-center text-[#1E293B]">
                        Light
                      </div>
                      <span className="text-sm">Light Mode</span>
                    </div>
                    
                    <div className="border border-gray-200 rounded-md p-4 flex flex-col items-center cursor-pointer">
                      <div className="w-16 h-16 bg-[#1E293B] border border-gray-700 rounded mb-2 flex items-center justify-center text-white">
                        Dark
                      </div>
                      <span className="text-sm">Dark Mode</span>
                    </div>
                    
                    <div className="border border-gray-200 rounded-md p-4 flex flex-col items-center cursor-pointer">
                      <div className="w-16 h-16 bg-gradient-to-b from-[#F8FAFC] to-[#1E293B] border border-gray-200 rounded mb-2 flex items-center justify-center text-[#1E293B]">
                        Auto
                      </div>
                      <span className="text-sm">System Default</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-base font-medium text-[#1E293B] mb-3">Dashboard Layout</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-gray-200 rounded-md p-4 flex flex-col items-center cursor-pointer bg-white shadow">
                      <div className="w-full h-24 bg-gray-100 rounded mb-2 p-2">
                        <div className="w-full h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="flex space-x-2">
                          <div className="w-1/3 h-16 bg-gray-200 rounded"></div>
                          <div className="w-1/3 h-16 bg-gray-200 rounded"></div>
                          <div className="w-1/3 h-16 bg-gray-200 rounded"></div>
                        </div>
                      </div>
                      <span className="text-sm">Default Layout</span>
                    </div>
                    
                    <div className="border border-gray-200 rounded-md p-4 flex flex-col items-center cursor-pointer">
                      <div className="w-full h-24 bg-gray-100 rounded mb-2 p-2">
                        <div className="w-full h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="flex space-x-2">
                          <div className="w-1/2 h-16 bg-gray-200 rounded"></div>
                          <div className="w-1/2 h-16 bg-gray-200 rounded"></div>
                        </div>
                      </div>
                      <span className="text-sm">Compact Layout</span>
                    </div>
                  </div>
                </div>
                
                <Button>Save Appearance</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="company">
          <Card>
            <CardHeader className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-[#1E293B]">Company Information</h2>
            </CardHeader>
            <CardContent className="p-6">
              <form className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    placeholder="Your company name"
                    defaultValue="BRIM Equipment Dealership"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    placeholder="Your industry"
                    defaultValue="Agricultural & Construction Equipment"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    placeholder="Company address"
                    defaultValue="123 Equipment Lane, Machinery City, MC 12345"
                    className="h-20"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    placeholder="Company phone number"
                    defaultValue="(555) 123-4567"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    placeholder="Company website"
                    defaultValue="https://www.brimcrm.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="logo">Company Logo URL</Label>
                  <Input
                    id="logo"
                    placeholder="URL to company logo"
                    defaultValue=""
                  />
                </div>
                
                <Button>Save Company Information</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {user?.role === "manager" && (
          <TabsContent value="users">
            <UserManagement />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
