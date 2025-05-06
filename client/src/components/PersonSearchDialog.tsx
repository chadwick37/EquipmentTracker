import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search } from "lucide-react";

interface Person {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  status: string;
  type: string;
}

interface PersonSearchDialogProps {
  selectedPeople: number[];
  onSelect: (selectedIds: number[]) => void;
  trigger?: React.ReactNode;
  people?: Person[];
}

export default function PersonSearchDialog({
  selectedPeople,
  onSelect,
  trigger,
  people: providedPeople
}: PersonSearchDialogProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  
  // Debug logs for selected people
  useEffect(() => {
    console.log("PersonSearchDialog - selectedPeople prop:", selectedPeople);
  }, [selectedPeople]);
  
  // Load selected people when dialog opens
  useEffect(() => {
    if (open) {
      console.log("Dialog opened, setting selected to:", selectedPeople);
      setSelected(Array.isArray(selectedPeople) ? selectedPeople : []);
    }
  }, [open, selectedPeople]);

  // Use provided people or fetch them if not provided
  const { data: fetchedPeople = [] } = useQuery<Person[]>({ 
    queryKey: ["/api/people"],
    enabled: !providedPeople, // Only fetch if people aren't provided
  });
  
  // Use provided people if available, otherwise use fetched people
  const allPeople = providedPeople || fetchedPeople;

  // Filter people based on search query
  const filteredPeople = allPeople.filter(person => {
    const query = searchQuery.toLowerCase();
    return (
      person.contactName.toLowerCase().includes(query) ||
      person.company.toLowerCase().includes(query) ||
      (person.email && person.email.toLowerCase().includes(query)) ||
      (person.phone && person.phone.toLowerCase().includes(query))
    );
  });

  const handleToggleSelect = (id: number) => {
    console.log("Toggling selection for person ID:", id);
    setSelected(current => {
      const newSelection = current.includes(id)
        ? current.filter(personId => personId !== id)
        : [...current, id];
      console.log("Updated selection:", newSelection);
      return newSelection;
    });
  };

  const handleSave = () => {
    console.log("PersonSearchDialog - Saving selection:", selected);
    onSelect(selected);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Search className="mr-2 h-4 w-4" />
            Associate People
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]" aria-describedby="dialog-description">
        <DialogHeader>
          <DialogTitle>Search and Select People</DialogTitle>
          <DialogDescription id="dialog-description">
            Search for people to associate with this deal. You can select multiple people.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, company, email or phone..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <ScrollArea className="h-[300px] rounded-md border p-2">
            {filteredPeople.length === 0 ? (
              <div className="p-2 text-center text-sm text-muted-foreground">
                No people found matching your search criteria.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredPeople.map((person) => (
                  <div 
                    key={person.id} 
                    className="flex items-center space-x-2 p-2 rounded-lg hover:bg-slate-100"
                  >
                    <Checkbox 
                      id={`person-${person.id}`}
                      checked={selected.includes(person.id)}
                      onCheckedChange={() => handleToggleSelect(person.id)}
                    />
                    <Label 
                      htmlFor={`person-${person.id}`}
                      className="flex-1 flex justify-between cursor-pointer"
                    >
                      <div>
                        <div className="font-medium">{person.contactName}</div>
                        <div className="text-sm text-muted-foreground">{person.company}</div>
                      </div>
                      <div className="text-right text-sm">
                        {person.phone && <div>{person.phone}</div>}
                        {person.email && <div className="text-muted-foreground">{person.email}</div>}
                      </div>
                    </Label>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
          
          <div className="text-sm text-muted-foreground">
            {selected.length} {selected.length === 1 ? 'person' : 'people'} selected
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Selection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}