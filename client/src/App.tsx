import { Route, Switch, Router } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";

import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import People from "@/pages/People";
import PersonDetail from "@/pages/PersonDetail";
import PersonEdit from "@/pages/PersonEdit"; // Add import for the PersonEdit component
import Deals from "@/pages/Deals";
import DealDetail from "@/pages/DealDetail_new";
import Pipeline from "@/pages/Pipeline";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";

function AppRoutes() {
  return (
    <Layout>
      <Switch>
        <ProtectedRoute path="/" component={Dashboard} />
        <ProtectedRoute path="/people" component={People} />
        <ProtectedRoute path="/people/new" component={PersonDetail} />
        <ProtectedRoute path="/people/:id/edit" component={PersonEdit} />
        <ProtectedRoute path="/deals" component={Deals} />
        <ProtectedRoute path="/deals/new" component={DealDetail} />
        <ProtectedRoute path="/deals/:id/edit" component={DealDetail} />
        <ProtectedRoute path="/pipeline" component={Pipeline} />
        <ProtectedRoute path="/reports" component={Reports} />
        <ProtectedRoute path="/settings" component={Settings} />
        <Route path="/auth" component={AuthPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Router>
            <AppRoutes />
          </Router>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
