import { ReactNode } from "react";
import Sidebar from "@/components/Sidebar";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { PlusIcon, BellIcon, FolderPlusIcon, SearchIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import PersonForm from "@/components/PersonForm";
import DealForm from "@/components/DealForm";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const { data: salespersons = [] } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
    enabled: !!user, // Only run query if user is authenticated
  });
  
  const { data: people = [] } = useQuery<any[]>({
    queryKey: ["/api/people"],
    enabled: !!user, // Only run query if user is authenticated
  });
  
  const { data: leadSources = [] } = useQuery<any[]>({
    queryKey: ["/api/lead-sources"],
    enabled: !!user, // Only run query if user is authenticated
  });
  
  // We'll use salespersons directly for the dropdown since that endpoint is working
  const { data: users = [] } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
    enabled: !!user, // Only run query if user is authenticated
  });

  // If the current route is /auth, render children without the layout
  if (location === "/auth") {
    return <>{children}</>;
  }

  // Get page title based on current path
  const getPageTitle = () => {
    switch (location) {
      case "/":
        return "Dashboard";
      case "/people":
        return "People";
      case "/deals":
        return "Deals";
      case "/pipeline":
        return "Pipeline";
      case "/reports":
        return "Reports";
      case "/settings":
        return "Settings";
      default:
        return "BRIM CRM";
    }
  };

  const handleCreatePerson = async (values: any) => {
    await apiRequest("POST", "/api/people", values);
    queryClient.invalidateQueries({ queryKey: ["/api/people"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
  };

  const handleCreateDeal = async (values: any) => {
    await apiRequest("POST", "/api/deals", values);
    queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation */}
        <header className="bg-white shadow-sm z-10">
          <div className="px-6 py-4 flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-darkText font-inter">
              {getPageTitle()}
            </h1>
            <div className="flex items-center space-x-4">
              {user && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button className="flex items-center text-sm rounded-md bg-primary text-white hover:bg-blue-600" size="icon">
                        <PlusIcon className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Dialog>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            New Person
                          </DropdownMenuItem>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <PersonForm
                            onSubmit={handleCreatePerson}
                            salespersons={users} 
                          />
                        </DialogContent>
                      </Dialog>
                      
                      <Dialog>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            New Deal
                          </DropdownMenuItem>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DealForm
                            onSubmit={handleCreateDeal}
                            salespersons={users}
                            allPeople={people} 
                            leadSources={leadSources}
                          />
                        </DialogContent>
                      </Dialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  <Button variant="ghost" size="icon">
                    <BellIcon className="h-6 w-6" />
                  </Button>
                  
                  <Button variant="ghost" size="icon">
                    <FolderPlusIcon className="h-6 w-6" />
                  </Button>
                  
                  <div className="relative">
                    <SearchIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <Input
                      type="text"
                      placeholder="Search..."
                      className="w-64 pl-10 pr-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-[#F8FAFC] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
