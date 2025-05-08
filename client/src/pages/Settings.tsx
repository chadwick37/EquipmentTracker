import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useSearch } from "wouter";
import UserManagement from "./UserManagement";
import UserProfile from "@/components/UserProfile";
import ChangePassword from "@/components/ChangePassword";
import GmailIntegration from "@/components/GmailIntegration";

export default function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const search = useSearch();
  
  // Parse query parameters for tab and userId
  const params = new URLSearchParams(search);
  const tabParam = params.get('tab');
  const userIdParam = params.get('userId');
  
  // Default to current user if not specified
  const viewUserId = userIdParam ? parseInt(userIdParam, 10) : user?.id;

  // Set the initial tab value based on URL parameters
  const [activeTab, setActiveTab] = useState<string>("profile");

  // Initialize tab from URL parameter
  useEffect(() => {
    if (tabParam && ["profile", "notifications", "appearance", "company", "users", "integrations"].includes(tabParam)) {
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
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          {user?.role === "manager" && (
            <TabsTrigger value="company">Company</TabsTrigger>
          )}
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
          {user?.role === "manager" ? (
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
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-center flex-col py-8">
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-medium text-red-600">Access Restricted</h3>
                    <p className="text-muted-foreground">Only managers can access company settings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="integrations">
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-[#1E293B]">Email Integrations</h2>
            <GmailIntegration />
          </div>
        </TabsContent>

        <TabsContent value="users">
          {user?.role === "manager" ? (
            <UserManagement />
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-center flex-col py-8">
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-medium text-red-600">Access Restricted</h3>
                    <p className="text-muted-foreground">Only managers can access user management</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
