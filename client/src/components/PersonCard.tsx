import { useState } from "react";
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
  Pencil,
  X
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import EmailComposer from "@/components/EmailComposer";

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
  onRemove?: () => void;
  removable?: boolean;
}

export default function PersonCard({ 
  person, 
  isPrimary = false,
  onSetAsPrimary,
  onRemove,
  removable = false
}: PersonCardProps) {
  // Use wouter's location hook for programmatic navigation
  const [, setLocation] = useLocation();
  
  // State for email composer
  const [isEmailComposerOpen, setIsEmailComposerOpen] = useState(false);
  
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
          <Button 
            variant="ghost" 
            size="sm"
            title="Edit this person"
            onClick={(e) => {
              e.stopPropagation();
              console.log("Using wouter navigation for person:", person.id);
              
              // Use wouter's programmatic navigation
              setLocation(`/people/${person.id}`);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          
          {/* Remove person button */}
          {removable && onRemove && (
            <Button 
              variant="ghost" 
              size="sm"
              className="text-red-500 hover:text-red-700 hover:bg-red-50"
              title="Remove person from deal"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemove();
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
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
              <button 
                onClick={() => setIsEmailComposerOpen(true)}
                className="text-primary hover:underline text-left"
              >
                {email}
              </button>
            </div>
          )}
          {fullAddress && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <a 
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {fullAddress}
              </a>
            </div>
          )}
        </div>
      </CardContent>
      
      {/* Email Composer Dialog */}
      {email && (
        <EmailComposer
          isOpen={isEmailComposerOpen}
          onClose={() => setIsEmailComposerOpen(false)}
          defaultTo={email}
          defaultSubject=""
          personId={person.id}
          onEmailSent={() => {
            setIsEmailComposerOpen(false);
            // Optionally refresh data or show success message
          }}
        />
      )}
    </Card>
  );
}