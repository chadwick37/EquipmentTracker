import { Route, Switch, Router } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { TooltipProvider } from "@/components/ui/tooltip";

import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import People from "@/pages/People";
import PersonDetail from "@/pages/PersonDetail";
import Deals from "@/pages/Deals";
import DealDetail from "@/pages/DealDetail_new";
import Pipeline from "@/pages/Pipeline";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/not-found";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router>
          <Layout>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/people" component={People} />
              <Route path="/people/new" component={PersonDetail} />
              <Route path="/people/:id/edit" component={PersonDetail} />
              <Route path="/deals" component={Deals} />
              <Route path="/deals/new" component={DealDetail} />
              <Route path="/deals/:id/edit" component={DealDetail} />
              <Route path="/pipeline" component={Pipeline} />
              <Route path="/reports" component={Reports} />
              <Route path="/settings" component={Settings} />
              <Route component={NotFound} />
            </Switch>
          </Layout>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
