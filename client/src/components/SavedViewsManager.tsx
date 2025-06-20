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
import { BookmarkIcon, SaveIcon, Trash2Icon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SavedViewsManagerProps {
  tableType: 'deals' | 'people';
  currentColumns: string[];
  onLoadView: (view: SavedTableView) => void;
}

export function SavedViewsManager({ tableType, currentColumns, onLoadView }: SavedViewsManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [viewName, setViewName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: savedViews = [] } = useQuery<SavedTableView[]>({
    queryKey: ["/api/saved-views", tableType],
  });

  const saveViewMutation = useMutation({
    mutationFn: async (data: { name: string; tableType: string; visibleColumns: string[] }) => {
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
    });
  };

  const handleLoadView = (view: SavedTableView) => {
    onLoadView(view);
    toast({
      title: "View loaded",
      description: `Loaded view "${view.name}"`,
    });
  };

  const handleDeleteView = (id: number, name: string) => {
    if (confirm(`Are you sure you want to delete the saved view "${name}"?`)) {
      deleteViewMutation.mutate(id);
    }
  };

  return (
    <div className="flex gap-2">
      {savedViews.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <BookmarkIcon className="mr-2 h-4 w-4" />
              Load View
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 z-[9999]">
            <DropdownMenuLabel>Saved Views</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {savedViews.map((view) => (
              <div key={view.id} className="flex items-center justify-between px-2 py-1 hover:bg-gray-50">
                <button
                  onClick={() => handleLoadView(view)}
                  className="flex-1 text-left text-sm py-1 hover:text-blue-600"
                >
                  {view.name}
                </button>
                <button
                  onClick={() => handleDeleteView(view.id, view.name)}
                  className="p-1 hover:text-red-600"
                  title="Delete view"
                >
                  <Trash2Icon className="h-3 w-3" />
                </button>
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
        <DialogContent className="z-[10000]">
          <DialogHeader>
            <DialogTitle>Save Table View</DialogTitle>
            <DialogDescription>
              Save your current column selection and filters as a named view that you can reload later.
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
            <div className="text-sm text-gray-600">
              Current columns: {currentColumns.join(", ")}
            </div>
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
    </div>
  );
}