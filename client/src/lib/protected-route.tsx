import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route, RouteComponentProps } from "wouter";

interface ProtectedRouteProps {
  path: string;
  component: React.ComponentType;
  requiredRole?: "manager" | "salesperson";
}

export function ProtectedRoute({
  path,
  component: Component,
  requiredRole,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <Route path={path}>
        {() => (
          <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
      </Route>
    );
  }

  // If no user is logged in, redirect to auth page
  if (!user) {
    console.log("No authenticated user found, redirecting to auth page");
    return (
      <Route path={path}>
        {() => {
          // Use a more forceful redirect to ensure it works
          setTimeout(() => {
            window.location.href = "/auth";
          }, 100);
          return (
            <div className="flex items-center justify-center min-h-screen">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Redirecting to login...</span>
            </div>
          );
        }}
      </Route>
    );
  }

  // Check for role-based access if specified
  if (requiredRole && user.role !== requiredRole && user.role !== "manager") {
    // Managers can access any route, otherwise check specific role
    return (
      <Route path={path}>
        {() => (
          <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
            <h1 className="text-2xl font-semibold mb-4">Access Denied</h1>
            <p>
              You don't have permission to access this page.
            </p>
          </div>
        )}
      </Route>
    );
  }

  // If authenticated and authorized, render the component
  return (
    <Route path={path}>
      {(params) => <Component {...params} />}
    </Route>
  );
}