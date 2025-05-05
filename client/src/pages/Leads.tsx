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
import { formatDate, getStatusColor, getTypeColor } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import LeadForm from "@/components/LeadForm";
import { Lead } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function Leads() {
  const [search, setSearch] = useState("");
  
  const { data: leads, isLoading } = useQuery({
    queryKey: ["/api/leads"],
  });
  
  const { data: salespersons } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const handleCreateLead = async (data: any) => {
    await apiRequest("POST", "/api/leads", data);
    queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
  };
  
  const handleUpdateLead = async (id: number, data: any) => {
    await apiRequest("PUT", `/api/leads/${id}`, data);
    queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
  };
  
  // Filter leads by search term
  const filteredLeads = leads
    ? leads.filter(
        (lead: Lead) =>
          lead.company.toLowerCase().includes(search.toLowerCase()) ||
          lead.contactName.toLowerCase().includes(search.toLowerCase()) ||
          (lead.email && lead.email.toLowerCase().includes(search.toLowerCase()))
      )
    : [];
  
  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[#1E293B]">Leads</h1>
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
        <h1 className="text-2xl font-bold text-[#1E293B]">Leads</h1>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4" />
              Add Lead
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <LeadForm onSubmit={handleCreateLead} salespersons={salespersons || []} />
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All Leads</h2>
            <div className="relative w-64">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search leads..."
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
                  <TableHead>Company</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {search ? "No leads found matching your search" : "No leads found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLeads.map((lead: Lead) => (
                    <TableRow key={lead.id}>
                      <TableCell className="font-medium">{lead.company}</TableCell>
                      <TableCell>{lead.contactName}</TableCell>
                      <TableCell>{lead.email || "-"}</TableCell>
                      <TableCell>{lead.phone || "-"}</TableCell>
                      <TableCell>
                        {lead.type && (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(lead.type)}`}>
                            {lead.type}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(lead.status)}`}>
                          {lead.status}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(lead.createdAt)}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[600px]">
                            <LeadForm 
                              lead={lead} 
                              onSubmit={(data) => handleUpdateLead(lead.id, data)} 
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
