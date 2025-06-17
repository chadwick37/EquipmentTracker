import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface NotificationPreferencesProps {
  userId: number;
}

interface UserNotificationPreferences {
  id: number;
  userId: number;
  emailNotifications: boolean;
  leadAssignments: boolean;
  dealUpdates: boolean;
  taskReminders: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export default function NotificationPreferences({ userId }: NotificationPreferencesProps) {
  const { toast } = useToast();
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    leadAssignments: true,
    dealUpdates: true,
    taskReminders: true,
  });

  // Fetch user notification preferences
  const { data: userPreferences, isLoading, error } = useQuery<UserNotificationPreferences>({
    queryKey: ['/api/users', userId, 'notification-preferences'],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/users/${userId}/notification-preferences`);
      return response.json();
    },
    enabled: !!userId,
  });

  // Update local state when data is fetched
  useEffect(() => {
    if (userPreferences) {
      setPreferences({
        emailNotifications: userPreferences.emailNotifications,
        leadAssignments: userPreferences.leadAssignments,
        dealUpdates: userPreferences.dealUpdates,
        taskReminders: userPreferences.taskReminders,
      });
    }
  }, [userPreferences]);

  // Mutation to save preferences
  const saveMutation = useMutation({
    mutationFn: async (newPreferences: typeof preferences) => {
      const response = await apiRequest('PUT', `/api/users/${userId}/notification-preferences`, newPreferences);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Preferences saved",
        description: "Your notification preferences have been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'notification-preferences'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error saving preferences",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePreferenceChange = (key: keyof typeof preferences, value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = () => {
    saveMutation.mutate(preferences);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            Failed to load notification preferences
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-[#1E293B]">Notification Preferences</h2>
        <p className="text-sm text-gray-500">
          Control how and when you receive notifications about CRM activities
        </p>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-[#1E293B]">Email Notifications</h3>
              <p className="text-sm text-gray-500">
                Receive email notifications for various activities (must be enabled for other notifications to work)
              </p>
            </div>
            <Switch
              checked={preferences.emailNotifications}
              onCheckedChange={(value) => handlePreferenceChange('emailNotifications', value)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-[#1E293B]">Lead Assignments</h3>
              <p className="text-sm text-gray-500">
                Get notified when a lead is assigned to you
              </p>
            </div>
            <Switch
              checked={preferences.leadAssignments}
              onCheckedChange={(value) => handlePreferenceChange('leadAssignments', value)}
              disabled={!preferences.emailNotifications}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-[#1E293B]">Deal Updates</h3>
              <p className="text-sm text-gray-500">
                Receive notifications for deal status changes and updates
              </p>
            </div>
            <Switch
              checked={preferences.dealUpdates}
              onCheckedChange={(value) => handlePreferenceChange('dealUpdates', value)}
              disabled={!preferences.emailNotifications}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-[#1E293B]">Task Reminders</h3>
              <p className="text-sm text-gray-500">
                Get reminders for upcoming and overdue tasks
              </p>
            </div>
            <Switch
              checked={preferences.taskReminders}
              onCheckedChange={(value) => handlePreferenceChange('taskReminders', value)}
              disabled={!preferences.emailNotifications}
            />
          </div>
          
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <Button 
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="min-w-[120px]"
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                'Save Preferences'
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}