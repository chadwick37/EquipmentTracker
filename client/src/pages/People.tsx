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
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PlusIcon, SearchIcon, Trash2 } from "lucide-react";
import { formatDate, getStatusColor, getTypeColor } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import PersonForm from "@/components/PersonForm";
import { Person } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

interface PersonData {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  type: string;
  status: string;
  createdAt: string;
}

export default function People() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState<{[key: number]: boolean}>({});
  const { toast } = useToast();
  
  const { data: people = [], isLoading } = useQuery<PersonData[]>({
    queryKey: ["/api/people"],
  });
  
  const { data: salespersons = [] } = useQuery({
    queryKey: ["/api/salespersons"],
  });
  
  const handleCreatePerson = async (values: any) => {
    try {
      // Check for duplicate email
      if (values.email) {
        const existingPerson = people.find(p => p.email === values.email);
        if (existingPerson) {
          toast({
            title: "Duplicate email",
            description: "A person with this email address already exists.",
            variant: "destructive",
          });
          return;
        }
      }
      
      await apiRequest("POST", "/api/people", values);
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      
      // Close dialog and show success toast
      setOpen(false);
      toast({
        title: "Person added",
        description: "The person has been successfully added.",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add the person. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleUpdatePerson = async (id: number, values: any) => {
    try {
      // Check for duplicate email
      if (values.email) {
        const existingPerson = people.find(p => p.email === values.email && p.id !== id);
        if (existingPerson) {
          toast({
            title: "Duplicate email",
            description: "A person with this email address already exists.",
            variant: "destructive",
          });
          return;
        }
      }
      
      await apiRequest("PUT", `/api/people/${id}`, values);
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      
      // Close dialog and show success toast
      setEditDialogOpen(prev => ({...prev, [id]: false}));
      toast({
        title: "Person updated",
        description: "The person has been successfully updated.",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update the person. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleDeletePerson = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/people/${id}`);
      queryClient.invalidateQueries({ queryKey: ["/api/people"] });
      
      toast({
        title: "Person deleted",
        description: "The person has been successfully deleted.",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete the person. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Filter people by search term
  const filteredPeople = people.filter(
    (person) =>
      person.company.toLowerCase().includes(search.toLowerCase()) ||
      person.contactName.toLowerCase().includes(search.toLowerCase()) ||
      (person.email && person.email.toLowerCase().includes(search.toLowerCase()))
  );
  
  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-[#1E293B]">People</h1>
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
        <h1 className="text-2xl font-bold text-[#1E293B]">People</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4" />
              Add Person
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogTitle>Add Person</DialogTitle>
            <DialogDescription>Fill in the details to add a new person to the CRM.</DialogDescription>
            <PersonForm onSubmit={handleCreatePerson} salespersons={salespersons} />
          </DialogContent>
        </Dialog>
      </div>
      
      <Card>
        <CardHeader className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-[#1E293B]">All People</h2>
            <div className="relative w-64">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search people..."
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
                {filteredPeople.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {search ? "No people found matching your search" : "No people found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPeople.map((person) => (
                    <TableRow key={person.id}>
                      <TableCell className="font-medium">{person.company}</TableCell>
                      <TableCell>{person.contactName}</TableCell>
                      <TableCell>{person.email || "-"}</TableCell>
                      <TableCell>{person.phone || "-"}</TableCell>
                      <TableCell>
                        {person.type && (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(person.type)}`}>
                            {person.type}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(person.status)}`}>
                          {person.status}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(person.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Dialog 
                            open={editDialogOpen[person.id]} 
                            onOpenChange={(open) => setEditDialogOpen(prev => ({...prev, [person.id]: open}))}
                          >
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                Edit
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[600px]">
                              <DialogTitle>Edit Person</DialogTitle>
                              <DialogDescription>Update person information</DialogDescription>
                              <PersonForm 
                                person={person} 
                                onSubmit={(values) => handleUpdatePerson(person.id, values)} 
                                salespersons={salespersons}
                              />
                            </DialogContent>
                          </Dialog>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Person</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete {person.contactName} from {person.company}? 
                                  This action cannot be undone and will remove all associated data.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDeletePerson(person.id)}
                                  className="bg-red-500 hover:bg-red-600"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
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