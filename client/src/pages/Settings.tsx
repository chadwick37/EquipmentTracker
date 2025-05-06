import { useState } from "react";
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
import UserManagement from "./UserManagement";

export default function Settings() {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const { user } = useAuth();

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

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1E293B] mb-6">Settings</h1>
      
      <Tabs defaultValue="profile" className="w-full">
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-[#1E293B]">Profile Information</h2>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={profile.name}
                      onChange={handleInputChange}
                      placeholder="Your full name"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={profile.email}
                      onChange={handleInputChange}
                      placeholder="Your email address"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input
                      id="role"
                      name="role"
                      value={profile.role}
                      onChange={handleInputChange}
                      placeholder="Your role"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={profile.phone}
                      onChange={handleInputChange}
                      placeholder="Your phone number"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="avatarUrl">Profile Picture URL</Label>
                    <Input
                      id="avatarUrl"
                      name="avatarUrl"
                      value={profile.avatarUrl}
                      onChange={handleInputChange}
                      placeholder="URL to your profile picture"
                    />
                  </div>
                  
                  <Button type="submit" disabled={isUpdating}>
                    {isUpdating ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="p-6 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-[#1E293B]">Your Profile</h2>
              </CardHeader>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <Avatar className="h-24 w-24 mb-4">
                  <AvatarImage src={profile.avatarUrl || ""} alt={profile.name} />
                  <AvatarFallback className="text-lg">
                    {profile.name
                      ? profile.name
                          .split(" ")
                          .map(n => n[0])
                          .join("")
                          .toUpperCase()
                      : "U"}
                  </AvatarFallback>
                </Avatar>
                <h3 className="text-xl font-semibold mb-1">{profile.name}</h3>
                <p className="text-gray-500 mb-3">{profile.role}</p>
                <div className="text-sm text-gray-500 space-y-1 w-full">
                  <p className="flex justify-between">
                    <span>Email:</span>
                    <span className="text-gray-700">{profile.email}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Phone:</span>
                    <span className="text-gray-700">{profile.phone || "Not provided"}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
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
