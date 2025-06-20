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
  logoutMutation: UseMutationResult<boolean | void, Error, void>;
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
        if (res.status === 401) {
          return { authenticated: false };
        }
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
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
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || `HTTP ${res.status}`);
      }
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Login successful:", data);
      setUser(data.user);
      
      // Update the query cache with the authenticated user
      queryClient.setQueryData(["/api/auth/user"], { 
        authenticated: true, 
        user: data.user 
      });
      
      // Immediately refetch user data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Logged in successfully",
        description: `Welcome back, ${data.user.firstName}!`,
      });
    },
    onError: (error: Error) => {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error.message || "Authentication failed. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle register
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const res = await apiRequest("POST", "/api/auth/register", data);
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || `HTTP ${res.status}`);
      }
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Registration successful:", data);
      setUser(data.user);
      
      // Update the query cache with the authenticated user
      queryClient.setQueryData(["/api/auth/user"], { 
        authenticated: true, 
        user: data.user 
      });
      
      // Immediately refetch user data to ensure it's up to date
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      toast({
        title: "Account created successfully",
        description: `Welcome, ${data.user.firstName}!`,
      });
    },
    onError: (error: Error) => {
      console.error("Registration error:", error);
      toast({
        title: "Registration failed",
        description: error.message || "Registration failed. Please try again with a different email.",
        variant: "destructive",
      });
    },
  });

  // Handle logout
  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        const res = await apiRequest("POST", "/api/auth/logout");
        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || `HTTP ${res.status}`);
        }
        return true;
      } catch (error) {
        console.error("Logout API error:", error);
        // Even if the API call fails, we should still log out locally
        return false;
      }
    },
    onSuccess: () => {
      console.log("Logout successful (or forced)");
      
      // Clear user state regardless of API success
      setUser(null);
      
      // Clear query cache related to authenticated data
      queryClient.setQueryData(["/api/auth/user"], { authenticated: false });
      queryClient.clear();
      
      toast({
        title: "Logged out successfully",
        description: "You have been logged out.",
      });
      
      // Force reload the application in production
      if (import.meta.env.PROD) {
        setTimeout(() => {
          window.location.href = '/auth';
        }, 500);
      }
    },
    onError: (error: Error) => {
      console.error("Logout error:", error);
      
      // Even on error, clear local state
      setUser(null);
      queryClient.setQueryData(["/api/auth/user"], { authenticated: false });
      queryClient.clear();
      
      toast({
        title: "Logout issue",
        description: "You've been logged out locally, but there was an issue with the server. Please refresh the page.",
        variant: "destructive",
      });
      
      // Force reload in production
      if (import.meta.env.PROD) {
        setTimeout(() => {
          window.location.href = '/auth';
        }, 1000);
      }
    },
  });

  // Handle password change
  const changePasswordMutation = useMutation({
    mutationFn: async (data: ChangePasswordData) => {
      // apiRequest now returns the JSON directly
      return await apiRequest("POST", "/api/auth/change-password", data);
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
      // apiRequest now returns the JSON directly
      return await apiRequest("GET", `/api/invitations/validate/${token}`);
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