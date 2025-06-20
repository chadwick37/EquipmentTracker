import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { SavedTableView } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BookmarkIcon, SaveIcon, Trash2Icon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SavedViewsManagerProps {
  tableType: 'deals' | 'people';
  currentColumns: string[];
  currentFilters?: Record<string, any>;
  onLoadView: (view: SavedTableView) => void;
}

export function SavedViewsManager({ tableType, currentColumns, currentFilters = {}, onLoadView }: SavedViewsManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [viewToDelete, setViewToDelete] = useState<{ id: number; name: string } | null>(null);
  const [viewName, setViewName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: savedViews = [] } = useQuery<SavedTableView[]>({
    queryKey: ["/api/saved-views", tableType],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/saved-views/${tableType}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    },
  });

  const saveViewMutation = useMutation({
    mutationFn: async (data: { name: string; tableType: string; visibleColumns: string[]; filters?: Record<string, any> }) => {
      console.log("Saving view with data:", data);
      const res = await apiRequest("POST", "/api/saved-views", data);
      console.log("Response status:", res.status, "OK:", res.ok);
      
      if (!res.ok) {
        let errorText = `HTTP ${res.status}`;
        try {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorJson = await res.json();
            errorText = errorJson.error || errorJson.message || errorText;
          } else {
            errorText = await res.text() || errorText;
          }
        } catch (parseError) {
          console.error("Error parsing error response:", parseError);
        }
        console.error("Error response:", errorText);
        throw new Error(errorText);
      }
      
      const result = await res.json();
      console.log("Successfully saved view:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-views", tableType] });
      setIsDialogOpen(false);
      setViewName("");
      toast({
        title: "View saved",
        description: "Your table view has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      console.error("Save view error:", error);
      toast({
        title: "Save failed", 
        description: error.message || "Failed to save view",
        variant: "destructive",
      });
    },
  });

  const deleteViewMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/saved-views/${id}`);
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || `HTTP ${res.status}`);
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-views", tableType] });
      setIsDeleteDialogOpen(false);
      setViewToDelete(null);
      toast({
        title: "View deleted",
        description: "The saved view has been deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateViewMutation = useMutation({
    mutationFn: async (data: { id: number; name: string; tableType: string; visibleColumns: string[]; filters?: Record<string, any> }) => {
      const res = await apiRequest("PUT", `/api/saved-views/${data.id}`, {
        name: data.name,
        tableType: data.tableType,
        visibleColumns: data.visibleColumns,
        filters: data.filters,
      });
      if (!res.ok) {
        let errorText = `HTTP ${res.status}`;
        try {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorJson = await res.json();
            errorText = errorJson.error || errorJson.message || errorText;
          } else {
            errorText = await res.text() || errorText;
          }
        } catch (parseError) {
          console.error("Error parsing error response:", parseError);
        }
        throw new Error(errorText);
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-views", tableType] });
      toast({
        title: "View updated",
        description: "Saved view has been updated with current settings.",
      });
    },
    onError: (error: Error) => {
      console.error("Update view error:", error);
      toast({
        title: "Update failed",
        description: error.message || "Failed to update view",
        variant: "destructive",
      });
    },
  });



  const handleSaveView = () => {
    if (!viewName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your saved view.",
        variant: "destructive",
      });
      return;
    }

    saveViewMutation.mutate({
      name: viewName.trim(),
      tableType,
      visibleColumns: currentColumns,
      filters: currentFilters,
    });
  };

  const handleLoadView = (view: SavedTableView) => {
    onLoadView(view);
    toast({
      title: "View loaded",
      description: `Loaded view "${view.name}"`,
    });
  };

  const handleUpdateView = (view: SavedTableView) => {
    updateViewMutation.mutate({
      id: view.id,
      name: view.name,
      tableType,
      visibleColumns: currentColumns,
      filters: currentFilters,
    });
  };

  const handleDeleteView = (id: number, name: string) => {
    setViewToDelete({ id, name });
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteView = () => {
    if (viewToDelete) {
      deleteViewMutation.mutate(viewToDelete.id);
    }
  };

  return (
    <div className="flex gap-2">
      {savedViews.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <BookmarkIcon className="mr-2 h-4 w-4" />
              Saved Views ({savedViews.length})
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64 z-[8000]">
            <DropdownMenuLabel>Manage Saved Views</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {savedViews.map((view) => (
              <div key={view.id} className="flex items-center justify-between px-2 py-1 hover:bg-gray-50">
                <button
                  onClick={() => handleLoadView(view)}
                  className="flex-1 text-left text-sm py-1 hover:text-blue-600"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{view.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {view.visibleColumns.length} columns
                      {view.filters && Object.keys(view.filters).length > 0 && `, ${Object.keys(view.filters).length} filters`}
                    </span>
                  </div>
                </button>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleUpdateView(view)}
                    className="p-1 hover:text-blue-600"
                    title="Update view with current settings"
                  >
                    <SaveIcon className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => handleDeleteView(view.id, view.name)}
                    className="p-1 hover:text-red-600"
                    title="Delete view"
                  >
                    <Trash2Icon className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline">
            <SaveIcon className="mr-2 h-4 w-4" />
            Save View
          </Button>
        </DialogTrigger>
        <DialogContent className="z-[9000]">
          <DialogHeader>
            <DialogTitle>Save Table View</DialogTitle>
            <DialogDescription>
              Save your current column selection as a named view that you can reload later. You can also update existing views with new column settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="view-name">View Name</Label>
              <Input
                id="view-name"
                placeholder="Enter a name for this view..."
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
              />
            </div>
            
            <div className="text-sm text-muted-foreground space-y-2">
              <div>
                <p className="font-medium">Current columns ({currentColumns.length}):</p>
                <p className="break-words">{currentColumns.join(", ")}</p>
              </div>
              
              {currentFilters && Object.keys(currentFilters).length > 0 && (
                <div>
                  <p className="font-medium">Active filters ({Object.keys(currentFilters).length}):</p>
                  <p className="break-words text-xs">
                    {Object.entries(currentFilters).map(([column, filter]: [string, any]) => 
                      `${column}: ${filter.type || 'filtered'}`
                    ).join(", ")}
                  </p>
                </div>
              )}
            </div>

            {savedViews.length > 0 && (
              <div className="text-xs text-muted-foreground border-t pt-2">
                <p>Tip: You can also update existing views using the save icon in the dropdown menu.</p>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveView}
              disabled={saveViewMutation.isPending}
            >
              {saveViewMutation.isPending ? "Saving..." : "Save View"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="z-[10000]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Saved View</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the saved view "{viewToDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteView}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteViewMutation.isPending}
            >
              {deleteViewMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}