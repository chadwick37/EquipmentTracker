import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { PlusIcon, SearchIcon } from "lucide-react";
import { formatCurrency, formatDate, getStageBackgroundColor, getTypeColor } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import DealForm from "@/components/DealForm";
import { Deal } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function Deals() {
  const [search, setSearch] = useState("");
  
  const { data: deals, isLoading } = useQuery({
    queryKey: ["/api/deals"],
  });
  
  const { data: salespersons } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const handleCreateDeal = async (data: any) => {
    await apiRequest("POST", "/api/deals", data);
    queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
  };
  
  const handleUpdateDeal = async (id: number, data: any) => {
    await apiRequest("PUT", `/api/deals/${id}`, data);
    queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard"] });
  };
  
  // Filter deals by search term
  const filteredDeals = deals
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
        <Dialog>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4" />
              Add Deal
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DealForm onSubmit={handleCreateDeal} salespersons={salespersons || []} />
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All Deals</h2>
            <div className="relative w-64">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search deals..."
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
                  <TableHead>Created</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDeals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {search ? "No deals found matching your search" : "No deals found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDeals.map((deal: Deal) => (
                    <TableRow key={deal.id}>
                      <TableCell className="font-medium">{deal.title}</TableCell>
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
                      <TableCell>{formatDate(deal.createdAt)}</TableCell>
                      <TableCell>{formatDate(deal.updatedAt)}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[600px]">
                            <DealForm 
                              deal={deal} 
                              onSubmit={(data) => handleUpdateDeal(deal.id, data)} 
                              salespersons={salespersons || []}
                            />
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
