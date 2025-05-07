import { ReactNode, useState } from "react";
import Sidebar from "@/components/Sidebar";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { PlusIcon, BellIcon, FolderPlusIcon, SearchIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import PersonForm from "@/components/PersonForm";
import DealForm from "@/components/DealForm";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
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
  const { toast } = useToast();
  const [personDialogOpen, setPersonDialogOpen] = useState(false);
  const [dealDialogOpen, setDealDialogOpen] = useState(false);
  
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
  
  // Use the new assignment options for dropdowns
  const { data: users = [] } = useQuery<any[]>({
    queryKey: ["/api/user-assignments"],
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
    try {
      // Check for duplicate email
      if (values.email) {
        const duplicatePerson = people.find((p: any) => 
          p.email === values.email && p.email !== null && p.email !== '');
        
        if (duplicatePerson) {
          toast({
            title: "Duplicate Email",
            description: `A person with the email "${values.email}" already exists in the system.`,
            variant: "destructive",
          });
          return;
        }
      }
      
      const response = await apiRequest("POST", "/api/people", values);
      const newPerson = await response.json();
      
      // Close the dialog
      setPersonDialogOpen(false);
      
      // Show success toast
      toast({
        title: "Person Added",
        description: `${newPerson.contactName} has been successfully added.`,
        variant: "default",
      });
      
      // Refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
    } catch (error) {
      console.error("Error creating person:", error);
      toast({
        title: "Error",
        description: "Failed to add person. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCreateDeal = async (values: any) => {
    try {
      // Make sure at least one person is associated with the deal
      if (!values.people || values.people.length === 0) {
        toast({
          title: "Missing Person",
          description: "A deal must be associated with at least one person.",
          variant: "destructive",
        });
        return;
      }
      
      const response = await apiRequest("POST", "/api/deals", values);
      const newDeal = await response.json();
      
      // Close the dialog
      setDealDialogOpen(false);
      
      // Show success toast
      toast({
        title: "Deal Added",
        description: `${newDeal.title} has been successfully added.`,
        variant: "default",
      });
      
      // Refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
    } catch (error) {
      console.error("Error creating deal:", error);
      toast({
        title: "Error",
        description: "Failed to add deal. Please try again.",
        variant: "destructive",
      });
    }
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
                      <Dialog open={personDialogOpen} onOpenChange={setPersonDialogOpen}>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            New Person
                          </DropdownMenuItem>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DialogTitle>Add New Person</DialogTitle>
                          <PersonForm
                            onSubmit={handleCreatePerson}
                            salespersons={users} 
                          />
                        </DialogContent>
                      </Dialog>
                      
                      <Dialog open={dealDialogOpen} onOpenChange={setDealDialogOpen}>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            New Deal
                          </DropdownMenuItem>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DialogTitle>Add New Deal</DialogTitle>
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
