import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface UserProfileProps {
  userId: number;
}

export default function UserProfile({ userId }: UserProfileProps) {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const { user: currentUser } = useAuth();

  // Get user data from API based on the ID
  // This could be the logged-in user or another user (for managers)
  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Profile form state
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    email: "",
    avatarUrl: "",
    phone: ""
  });

  // Fetch user data
  useEffect(() => {
    async function fetchUserData() {
      setIsLoading(true);
      try {
        const res = await apiRequest("GET", `/api/users/${userId}`);
        const data = await res.json();
        setUserData(data);
        setProfile({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          email: data.email || "",
          avatarUrl: data.avatarUrl || "",
          phone: data.phone || ""
        });
      } catch (error) {
        console.error("Error fetching user data:", error);
        toast({
          title: "Error",
          description: "Failed to load user profile data",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }

    if (userId) {
      fetchUserData();
    }
  }, [userId, toast]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      const updatedUser = await apiRequest("PATCH", `/api/users/${userId}`, profile);
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: "There was a problem updating the profile.",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="md:col-span-2">
        <CardHeader className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-[#1E293B]">Profile Information</h2>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  value={profile.firstName}
                  onChange={handleInputChange}
                  placeholder="First name"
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
                />
              </div>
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
                disabled={!currentUser || currentUser.role !== "manager"} // Only managers can change emails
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
          <h2 className="text-lg font-semibold text-[#1E293B]">Profile Preview</h2>
        </CardHeader>
        <CardContent className="p-6 flex flex-col items-center text-center">
          <Avatar className="h-24 w-24 mb-4">
            <AvatarImage src={profile.avatarUrl || ""} alt={`${profile.firstName} ${profile.lastName}`} />
            <AvatarFallback className="text-lg">
              {profile.firstName && profile.lastName
                ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`
                : "U"}
            </AvatarFallback>
          </Avatar>
          <h3 className="text-xl font-semibold mb-1">{profile.firstName} {profile.lastName}</h3>
          <p className="text-gray-500 mb-3">{userData?.role}</p>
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
  );
}