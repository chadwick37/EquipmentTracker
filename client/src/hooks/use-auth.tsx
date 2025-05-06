import { createContext, ReactNode, useContext, useState, useEffect } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
  useQueryClient,
} from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export type User = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: "manager" | "salesperson";
  active: boolean;
  avatarUrl?: string;
  salespersonId?: number;
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  token: string;
};

type ChangePasswordData = {
  currentPassword: string;
  newPassword: string;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  loginMutation: UseMutationResult<{ user: User }, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<{ user: User }, Error, RegisterData>;
  changePasswordMutation: UseMutationResult<{ success: boolean }, Error, ChangePasswordData>;
  validateInvitationMutation: UseMutationResult<{ valid: boolean; email: string; role: string }, Error, string>;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);

  // Get current user data
  const {
    data,
    error,
    isLoading,
  } = useQuery<{ authenticated: boolean; user?: User }>({
    queryKey: ["/api/auth/user"],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", "/api/auth/user");
        return await res.json();
      } catch (err) {
        // If we get a 401, just return not authenticated
        if (err instanceof Error && err.message.includes("401")) {
          return { authenticated: false };
        }
        throw err;
      }
    },
  });

  // Update user state when data changes
  useEffect(() => {
    if (data?.authenticated && data.user) {
      setUser(data.user);
    } else {
      setUser(null);
    }
  }, [data]);

  // Handle login
  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("POST", "/api/auth/login", credentials);
      return await res.json();
    },
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.setQueryData(["/api/auth/user"], { 
        authenticated: true, 
        user: data.user 
      });
      toast({
        title: "Logged in successfully",
        description: `Welcome back, ${data.user.firstName}!`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle register
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const res = await apiRequest("POST", "/api/auth/register", data);
      return await res.json();
    },
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.setQueryData(["/api/auth/user"], { 
        authenticated: true, 
        user: data.user 
      });
      toast({
        title: "Account created successfully",
        description: `Welcome, ${data.user.firstName}!`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle logout
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      setUser(null);
      queryClient.setQueryData(["/api/auth/user"], { authenticated: false });
      toast({
        title: "Logged out successfully",
        description: "You have been logged out.",
      });
      
      // Clear query cache
      queryClient.clear();
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle password change
  const changePasswordMutation = useMutation({
    mutationFn: async (data: ChangePasswordData) => {
      const res = await apiRequest("POST", "/api/auth/change-password", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Password changed successfully",
        description: "Your password has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Password change failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle invitation validation
  const validateInvitationMutation = useMutation({
    mutationFn: async (token: string) => {
      const res = await apiRequest("GET", `/api/invitations/validate/${token}`);
      return await res.json();
    },
    onError: (error: Error) => {
      toast({
        title: "Invalid invitation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        loginMutation,
        logoutMutation,
        registerMutation,
        changePasswordMutation,
        validateInvitationMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}