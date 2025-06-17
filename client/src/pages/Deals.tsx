import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { PlusIcon, SearchIcon } from "lucide-react";
import { formatCurrency, formatDate, getStageBackgroundColor, getTypeColor } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import DealForm from "@/components/DealForm";
import { Deal } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Deals() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState<{[key: number]: boolean}>({});
  const { toast } = useToast();
  
  const { data: deals, isLoading } = useQuery({
    queryKey: ["/api/deals"],
  });
  
  const { data: salespersons = [] } = useQuery<any[]>({
    queryKey: ["/api/salespersons"],
  });
  
  const handleCreateDeal = async (data: any) => {
    try {
      await apiRequest("POST", "/api/deals", data);
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
      
      // Close the dialog
      setOpen(false);
      
      // Show success toast
      toast({
        title: "Deal created",
        description: "The deal has been successfully created.",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create the deal. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleUpdateDeal = async (id: number, data: any) => {
    try {
      console.log("Updating deal with ID:", id, "and data:", data);
      
      // Extract people IDs from data for separate processing
      const peopleIds = Array.isArray(data.people) ? data.people : [];
      
      // Make the API request to update the deal (without people data)
      const dealData = { ...data };
      delete dealData.people; // Remove people from main deal data
      
      // Update the deal first
      const result = await apiRequest("PUT", `/api/deals/${id}`, dealData);
      console.log("Update deal result:", result);
      
      // Process people associations separately to ensure they're correctly updated
      try {
        // Get existing people to find which ones to add/remove
        const existingPeopleRes = await fetch(`/api/deals/${id}/people-with-details`);
        const existingPeople = await existingPeopleRes.json();
        const existingPeopleIds = Array.isArray(existingPeople) 
          ? existingPeople.map((dp: any) => dp.personId) 
          : [];
        
        console.log("Existing people IDs:", existingPeopleIds);
        console.log("New people IDs:", peopleIds);
        
        // Handle people associations in sequence to avoid race conditions
        const updatePeopleAssociations = async () => {
          // Remove old associations first
          for (const personId of existingPeopleIds) {
            if (!peopleIds.includes(personId)) {
              console.log("Removing person from deal:", personId);
              await apiRequest("DELETE", `/api/deals/${id}/people/${personId}`);
            }
          }
          
          // Add new associations
          for (const personId of peopleIds) {
            if (!existingPeopleIds.includes(personId)) {
              console.log("Adding person to deal:", personId);
              await apiRequest("POST", `/api/deals/${id}/people`, { personId });
            }
          }
          
          // If there's at least one person and no primary contact, set the first as primary
          if (peopleIds.length > 0) {
            // Re-fetch current people to check primary status after updates
            const updatedPeopleRes = await fetch(`/api/deals/${id}/people-with-details`);
            const updatedPeople = await updatedPeopleRes.json();
            const hasPrimary = Array.isArray(updatedPeople) && 
              updatedPeople.some((dp: any) => dp.isPrimary && peopleIds.includes(dp.personId));
            
            if (!hasPrimary) {
              console.log("Setting primary person:", peopleIds[0]);
              await apiRequest("POST", `/api/deals/${id}/people/${peopleIds[0]}/set-primary`);
            }
          }
        };
        
        // Execute people association updates
        await updatePeopleAssociations();
      } catch (peopleError) {
        console.error("Error updating people associations:", peopleError);
      }
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals", id, "people-with-details"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
      
      // Close the dialog
      setEditDialogOpen(prev => ({...prev, [id]: false}));
      
      // Show success toast
      toast({
        title: "Deal updated",
        description: "The deal has been successfully updated.",
        variant: "default",
      });
    } catch (error) {
      console.error("Error updating deal:", error);
      toast({
        title: "Error",
        description: "Failed to update the deal. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Filter deals by search term
  const filteredDeals = Array.isArray(deals) 
    ? deals.filter(
        (deal: Deal) =>
          deal.title.toLowerCase().includes(search.toLowerCase()) ||
          deal.product.toLowerCase().includes(search.toLowerCase())
      )
    : [];
  
  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[#1E293B]">Deals</h1>
          <Skeleton className="h-10 w-28" />
        </div>
        
        <Card>
          <CardHeader className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-10 w-64" />
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <Skeleton className="h-96 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#1E293B]">Deals</h1>
        <Link to="/deals/new">
          <Button className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add Deal
          </Button>
        </Link>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All Deals</h2>
            <div className="relative w-80">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by title, product..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deal</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDeals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                      {search ? "No deals found matching your search" : "No deals found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDeals.map((deal: Deal) => {
                    // Find the assigned salesperson
                    const assignedSalesperson = salespersons.find(s => s.id === deal.assignedTo);
                    
                    return (
                      <TableRow key={deal.id}>
                        <TableCell className="font-medium">
                          <Link to={`/deals/${deal.id}`}>
                            <span className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">
                              {deal.title}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell>{deal.product}</TableCell>
                        <TableCell>{formatCurrency(deal.amount)}</TableCell>
                        <TableCell>
                          {deal.type && (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(deal.type)}`}>
                              {deal.type}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStageBackgroundColor(deal.stage)}`}>
                            {deal.stage}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-gray-600">
                            {assignedSalesperson ? assignedSalesperson.name : "Unassigned"}
                          </span>
                        </TableCell>
                        <TableCell>{formatDate(deal.createdAt)}</TableCell>
                        <TableCell>{formatDate(deal.updatedAt)}</TableCell>
                        <TableCell>
                          <Link to={`/deals/${deal.id}`}>
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
