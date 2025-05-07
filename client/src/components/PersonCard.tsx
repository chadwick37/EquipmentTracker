import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Star, 
  StarOff,
  Pencil
} from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

interface Person {
  id: number;
  company: string;
  contactName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  status?: string;
  type?: string;
}

interface PersonCardProps {
  person: Person;
  isPrimary?: boolean;
  onSetAsPrimary?: () => void;
}

export default function PersonCard({ 
  person, 
  isPrimary = false,
  onSetAsPrimary 
}: PersonCardProps) {
  if (!person || !person.id) {
    return null;
  }

  // Get initials from contact name
  const getInitials = (name: string = "") => {
    return name
      .split(' ')
      .map(n => n?.[0] || "")
      .join('')
      .toUpperCase()
      .substring(0, 2) || "??";
  };

  // Safely get values
  const name = person.contactName || "Unknown";
  const company = person.company || "No Company";
  const email = person.email || "";
  const phone = person.phone || "";
  
  // Format full address if available
  const addressParts = [
    person.address,
    person.city, 
    person.state,
    person.zip
  ].filter(part => part && part.trim() !== "");
  
  const fullAddress = addressParts.length > 0 ? addressParts.join(", ") : "";

  return (
    <Card className={`overflow-hidden ${isPrimary ? 'border-primary' : ''}`}>
      <div className="flex items-start justify-between p-4 bg-slate-50">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 bg-primary">
            <AvatarFallback>{getInitials(name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{name}</div>
            <div className="text-sm text-muted-foreground flex items-center gap-1">
              <Building2 className="h-3 w-3" />
              {company}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {isPrimary && (
            <Badge variant="default" className="text-xs">PRIMARY</Badge>
          )}
          {!isPrimary && onSetAsPrimary && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={(e) => {
                e.preventDefault(); // Prevent navigation
                e.stopPropagation(); // Stop event bubbling
                onSetAsPrimary();
              }}
              title="Set as primary contact"
            >
              <StarOff className="h-4 w-4" />
            </Button>
          )}
          {/* Navigate to edit page for this specific person */}
          <Link to={`/people/${person.id}/edit`}>
            <Button 
              variant="ghost" 
              size="sm"
              title="Edit this person"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault(); // Try preventing default behavior
                // Debug what's happening
                console.log("Edit button clicked for person:", person.id);
                console.log("Attempting to navigate to:", `/people/${person.id}/edit`);
                // Manual navigation attempt
                window.location.href = `/people/${person.id}/edit`;
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
      <CardContent className="p-4 pt-3">
        <div className="space-y-2 text-sm">
          {phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{phone}</span>
            </div>
          )}
          {email && (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <a href={`mailto:${email}`} className="text-primary hover:underline">
                {email}
              </a>
            </div>
          )}
          {fullAddress && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{fullAddress}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}