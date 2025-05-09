import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface UserProfileProps {
  userId: number;
}

export default function UserProfile({ userId }: UserProfileProps) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Can only edit if it's your own profile or you're a manager
  const canEdit = currentUser?.id === userId || currentUser?.role === "manager";
  
  // Fetch user data
  const { data: user, isLoading } = useQuery({
    queryKey: [`/api/users/${userId}`],
    enabled: userId > 0,
  });

  // State for form data
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    website: "",
    storeAddress: "",
    jobTitle: "",
    avatarUrl: "",
  });

  // Update profile when data is loaded
  useEffect(() => {
    if (user) {
      setProfile({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        website: user.website || "",
        storeAddress: user.storeAddress || "",
        jobTitle: user.jobTitle || "",
        avatarUrl: user.avatarUrl || "",
      });
    }
  }, [user]);

  // Update profile mutation
  const updateProfile = useMutation({
    mutationFn: async (data: typeof profile) => {
      setIsUpdating(true);
      const response = await apiRequest("PATCH", `/api/users/${userId}`, data);
      // Check if response is OK before returning parsed JSON
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update profile");
      }
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      });
      setIsUpdating(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message || "There was a problem updating your profile.",
        variant: "destructive",
      });
      setIsUpdating(false);
    },
  });

  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate(profile);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">User not found</p>
        </CardContent>
      </Card>
    );
  }

  // Build initials for avatar
  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="md:col-span-2">
        <CardHeader className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-[#1E293B]">Profile Information</h2>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                name="firstName"
                value={profile.firstName}
                onChange={handleInputChange}
                placeholder="First name"
                disabled={!canEdit || isUpdating}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                name="lastName"
                value={profile.lastName}
                onChange={handleInputChange}
                placeholder="Last name"
                disabled={!canEdit || isUpdating}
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
                placeholder="Email address"
                disabled={!canEdit || isUpdating || currentUser?.role !== "manager"}
              />
              {canEdit && currentUser?.role !== "manager" && (
                <p className="text-sm text-muted-foreground">
                  Only managers can change email addresses
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                name="phone"
                value={profile.phone}
                onChange={handleInputChange}
                placeholder="Phone number"
                disabled={!canEdit || isUpdating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="jobTitle">Job Title</Label>
              <Input
                id="jobTitle"
                name="jobTitle"
                value={profile.jobTitle}
                onChange={handleInputChange}
                placeholder="Job title (e.g. Sales Manager)"
                disabled={!canEdit || isUpdating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="website">Company Website</Label>
              <Input
                id="website"
                name="website"
                value={profile.website}
                onChange={handleInputChange}
                placeholder="Company website URL"
                disabled={!canEdit || isUpdating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storeAddress">Store Address</Label>
              <Input
                id="storeAddress"
                name="storeAddress"
                value={profile.storeAddress}
                onChange={handleInputChange}
                placeholder="Store or office address"
                disabled={!canEdit || isUpdating}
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
                disabled={!canEdit || isUpdating}
              />
            </div>
            
            {canEdit && (
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? 
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </> : 
                  "Save Changes"
                }
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-[#1E293B]">User Profile</h2>
        </CardHeader>
        <CardContent className="p-6 flex flex-col items-center text-center">
          <Avatar className="h-24 w-24 mb-4">
            <AvatarImage src={user.avatarUrl || ""} alt={`${user.firstName} ${user.lastName}`} />
            <AvatarFallback className="text-lg">
              {initials || "U"}
            </AvatarFallback>
          </Avatar>
          <h3 className="text-xl font-semibold mb-1">{user.firstName} {user.lastName}</h3>
          <p className="text-gray-500 mb-3">{user.role}</p>
          <div className="text-sm text-gray-500 space-y-1 w-full">
            <p className="flex justify-between">
              <span>Email:</span>
              <span className="text-gray-700">{user.email}</span>
            </p>
            {user.phone && (
              <p className="flex justify-between">
                <span>Phone:</span>
                <span className="text-gray-700">{user.phone}</span>
              </p>
            )}
            {user.jobTitle && (
              <p className="flex justify-between">
                <span>Job Title:</span>
                <span className="text-gray-700">{user.jobTitle}</span>
              </p>
            )}
            {user.storeAddress && (
              <p className="flex justify-between">
                <span>Store:</span>
                <span className="text-gray-700">{user.storeAddress}</span>
              </p>
            )}
            <p className="flex justify-between">
              <span>Status:</span>
              <span className={user.active ? "text-green-600" : "text-red-600"}>
                {user.active ? "Active" : "Inactive"}
              </span>
            </p>
            <p className="flex justify-between">
              <span>Last Login:</span>
              <span className="text-gray-700">
                {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "Never"}
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}