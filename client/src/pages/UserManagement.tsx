import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { 
  AlertTriangleIcon, 
  CalendarIcon, 
  CheckIcon, 
  ClockIcon, 
  MailIcon, 
  MoreVerticalIcon, 
  RefreshCwIcon, 
  SendIcon,
  TrashIcon, 
  XIcon 
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Form schema for invitations
const invitationSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  role: z.enum(["manager", "salesperson"], {
    required_error: "Please select a role",
  }),
});

// Invitation type
interface Invitation {
  id: number;
  email: string;
  role: "manager" | "salesperson";
  status: "pending" | "accepted" | "expired";
  invitedBy: number;
  createdAt: string;
  expiresAt: string;
}

// User interface
interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: "salesperson" | "manager";
  active: boolean;
  avatarUrl?: string | null;
  lastLogin?: string | null;
  salespersonId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export default function UserManagement() {
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleteUserDialogOpen, setIsDeleteUserDialogOpen] = useState(false);
  const [isChangeRoleDialogOpen, setIsChangeRoleDialogOpen] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newRole, setNewRole] = useState<"manager" | "salesperson">("salesperson");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query users
  const { data: users = [], isLoading: isLoadingUsers } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  // Query invitations
  const { data: invitations = [], isLoading: isLoadingInvitations } = useQuery<Invitation[]>({
    queryKey: ["/api/invitations"],
  });

  // Invitation form
  const form = useForm<z.infer<typeof invitationSchema>>({
    resolver: zodResolver(invitationSchema),
    defaultValues: {
      email: "",
      role: "salesperson",
    },
  });

  // Create invitation mutation
  const createInvitationMutation = useMutation({
    mutationFn: async (values: z.infer<typeof invitationSchema>) => {
      const res = await apiRequest("POST", "/api/invitations", values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
      form.reset();
      setIsInviteDialogOpen(false);
      toast({
        title: "Invitation sent",
        description: "The user will receive an email with instructions to join.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send invitation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete invitation mutation
  const deleteInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/invitations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
      setIsDeleteDialogOpen(false);
      setSelectedInvitation(null);
      toast({
        title: "Invitation deleted",
        description: "The invitation has been successfully removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete invitation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Resend invitation mutation
  const resendInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      try {
        const res = await apiRequest("POST", `/api/invitations/${id}/resend`);
        // apiRequest already handles error checking and JSON parsing
        return res;
      } catch (error) {
        console.error("Error in resend invitation:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
      toast({
        title: "Invitation resent",
        description: "The invitation email has been sent again.",
      });
    },
    onError: (error: Error) => {
      console.error("Resend invitation mutation error:", error);
      toast({
        title: "Failed to resend invitation",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    },
  });
  
  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsDeleteUserDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: "User deleted",
        description: "The user has been successfully removed from the system.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Change user role mutation
  const changeRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: number; role: "manager" | "salesperson" }) => {
      const res = await apiRequest("PATCH", `/api/users/${id}/role`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsChangeRoleDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: "Role updated",
        description: "The user's role has been successfully updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update role",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle invitation form submit
  const onSubmit = (values: z.infer<typeof invitationSchema>) => {
    createInvitationMutation.mutate(values);
  };
  
  // Handle delete invitation
  const handleDeleteInvitation = (invitation: Invitation) => {
    setSelectedInvitation(invitation);
    setIsDeleteDialogOpen(true);
  };
  
  // Handle confirm delete
  const confirmDeleteInvitation = () => {
    if (selectedInvitation) {
      deleteInvitationMutation.mutate(selectedInvitation.id);
    }
  };
  
  // Handle resend invitation
  const handleResendInvitation = (id: number) => {
    resendInvitationMutation.mutate(id);
  };
  
  // Get current user info from auth context
  const { user: currentUser } = useAuth();
  const [location, setLocation] = useLocation();
  
  // Handle edit user
  const handleEditUser = (user: User) => {
    // Use React routing instead of direct window.location manipulation
    setLocation(`/settings?tab=profile&userId=${user.id}`);
  };
  
  // Handle change role
  const handleChangeRole = (user: User) => {
    // Can't change your own role
    if (user.id === currentUser?.id) {
      toast({
        title: "Cannot change your own role",
        description: "You are not allowed to change your own role.",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedUser(user);
    setNewRole(user.role);
    setIsChangeRoleDialogOpen(true);
  };
  
  // Handle delete user
  const handleDeleteUser = (user: User) => {
    // Can't delete your own account
    if (user.id === currentUser?.id) {
      toast({
        title: "Cannot delete your own account",
        description: "You are not allowed to delete your own account.",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedUser(user);
    setIsDeleteUserDialogOpen(true);
  };
  
  // Confirm change role
  const confirmChangeRole = () => {
    if (selectedUser) {
      changeRoleMutation.mutate({ id: selectedUser.id, role: newRole });
    }
  };
  
  // Confirm delete user
  const confirmDeleteUser = () => {
    if (selectedUser) {
      deleteUserMutation.mutate(selectedUser.id);
    }
  };

  // Function to get the status badge style
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 flex items-center">
            <ClockIcon className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case "accepted":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 flex items-center">
            <CheckIcon className="h-3 w-3 mr-1" />
            Accepted
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 flex items-center">
            <XIcon className="h-3 w-3 mr-1" />
            Expired
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div>
      <Tabs defaultValue="users" className="space-y-6">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="invitations">Invitations</TabsTrigger>
          </TabsList>

          <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <MailIcon className="h-4 w-4 mr-2" />
                Invite User
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite a new user</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="user@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="salesperson">Salesperson</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsInviteDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createInvitationMutation.isPending}
                    >
                      {createInvitationMutation.isPending ? "Sending..." : "Send Invitation"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage access to your BRIM CRM platform</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingUsers ? (
                <div className="text-center py-4">Loading users...</div>
              ) : (
                <div className="space-y-2">
                  {users.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">No users found</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {users.map((user) => (
                        <Card key={user.id} className="overflow-hidden">
                          <CardContent className="p-0">
                            <div className="flex items-center p-4">
                              <Avatar className="h-10 w-10 mr-4">
                                {user.avatarUrl && <AvatarImage src={user.avatarUrl} />}
                                <AvatarFallback>
                                  {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="font-medium">{user.firstName} {user.lastName}</div>
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                              </div>
                              <div className="flex items-center">
                                <Badge 
                                  variant={user.role === "manager" ? "default" : "secondary"}
                                  className="mr-2 capitalize"
                                >
                                  {user.role}
                                </Badge>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                      <MoreVerticalIcon className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleEditUser(user)}>
                                      <span className="h-4 w-4 mr-2">✏️</span>
                                      Edit User
                                    </DropdownMenuItem>
                                    
                                    {user.id === currentUser?.id ? (
                                      <DropdownMenuItem disabled className="opacity-50 cursor-not-allowed">
                                        <span className="h-4 w-4 mr-2">👤</span>
                                        Change Role
                                        <span className="ml-2 text-xs text-muted-foreground">(Cannot change own role)</span>
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => handleChangeRole(user)}>
                                        <span className="h-4 w-4 mr-2">👤</span>
                                        Change Role
                                      </DropdownMenuItem>
                                    )}
                                    
                                    <DropdownMenuSeparator />
                                    
                                    {user.id === currentUser?.id ? (
                                      <DropdownMenuItem disabled className="opacity-50 cursor-not-allowed text-red-600">
                                        <TrashIcon className="h-4 w-4 mr-2" />
                                        Delete User
                                        <span className="ml-2 text-xs text-muted-foreground">(Cannot delete own account)</span>
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem 
                                        onClick={() => handleDeleteUser(user)}
                                        className="text-red-600"
                                      >
                                        <TrashIcon className="h-4 w-4 mr-2" />
                                        Delete User
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invitations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Invitations</CardTitle>
              <CardDescription>Track and manage your sent invitations</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingInvitations ? (
                <div className="text-center py-4">Loading invitations...</div>
              ) : (
                <div className="space-y-2">
                  {invitations.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">No invitations found</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {invitations.map((invitation) => (
                        <Card key={invitation.id} className="overflow-hidden">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center">
                                <MailIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                                <span className="font-medium">{invitation.email}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {getStatusBadge(invitation.status)}
                                
                                {invitation.status === "pending" && (
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                        <MoreVerticalIcon className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem 
                                        onClick={() => handleResendInvitation(invitation.id)}
                                        disabled={resendInvitationMutation.isPending}
                                      >
                                        <SendIcon className="h-4 w-4 mr-2" />
                                        Resend invitation
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem 
                                        onClick={() => handleDeleteInvitation(invitation)}
                                        className="text-red-600"
                                      >
                                        <TrashIcon className="h-4 w-4 mr-2" />
                                        Delete invitation
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                )}
                              </div>
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center mt-1">
                              <span className="capitalize">{invitation.role}</span>
                              <span className="mx-2">•</span>
                              <CalendarIcon className="h-3 w-3 mr-1" />
                              <span>
                                {invitation.status === "pending"
                                  ? `Expires ${formatDistanceToNow(new Date(invitation.expiresAt), { addSuffix: true })}`
                                  : `Created ${formatDistanceToNow(new Date(invitation.createdAt), { addSuffix: true })}`}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Delete Invitation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Invitation</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the invitation for <span className="font-medium">{selectedInvitation?.email}</span>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 pt-2">
            <AlertTriangleIcon className="h-5 w-5 text-amber-500" />
            <p className="text-sm text-muted-foreground">
              {selectedInvitation?.status === "pending" 
                ? "This will prevent the user from being able to join with the existing invitation link."
                : "This will remove the invitation record from the system."}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setSelectedInvitation(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteInvitation}
              disabled={deleteInvitationMutation.isPending}
            >
              {deleteInvitationMutation.isPending ? "Deleting..." : "Delete Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={isDeleteUserDialogOpen} onOpenChange={setIsDeleteUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the user <span className="font-medium">{selectedUser?.firstName} {selectedUser?.lastName}</span>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 pt-2">
            <AlertTriangleIcon className="h-5 w-5 text-red-500" />
            <p className="text-sm text-muted-foreground">
              Deleting this user will remove their access to the system and all associated data will be orphaned.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteUserDialogOpen(false);
                setSelectedUser(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteUser}
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Role Dialog */}
      <Dialog open={isChangeRoleDialogOpen} onOpenChange={setIsChangeRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>
              Change the role for <span className="font-medium">{selectedUser?.firstName} {selectedUser?.lastName}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex items-center gap-2">
              <Label className="w-20">Current:</Label>
              <Badge variant={selectedUser?.role === "manager" ? "default" : "secondary"} className="capitalize">
                {selectedUser?.role}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Label className="w-20">New Role:</Label>
              <Select value={newRole} onValueChange={(value: "manager" | "salesperson") => setNewRole(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="salesperson">Salesperson</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsChangeRoleDialogOpen(false);
                setSelectedUser(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmChangeRole}
              disabled={changeRoleMutation.isPending || newRole === selectedUser?.role}
            >
              {changeRoleMutation.isPending ? "Updating..." : "Change Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}