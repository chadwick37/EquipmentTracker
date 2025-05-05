import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import {
  HomeIcon,
  UsersIcon,
  Store,
  ChartBarIcon,
  Heading6,
  LayoutListIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navigation = [
  { name: "Dashboard", href: "/", icon: HomeIcon },
  { name: "People", href: "/people", icon: UsersIcon },
  { name: "Deals", href: "/deals", icon: Store },
  { name: "Pipeline", href: "/pipeline", icon: LayoutListIcon },
  { name: "Reports", href: "/reports", icon: ChartBarIcon },
  { name: "Settings", href: "/settings", icon: Heading6 },
];

interface SalespersonData {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatarUrl?: string;
}

export default function Sidebar() {
  const [location] = useLocation();
  const { data: currentUser } = useQuery<SalespersonData>({
    queryKey: ["/api/salespersons/1"],
  });

  return (
    <div className="w-64 bg-white shadow-md flex-shrink-0 border-r border-gray-200 flex flex-col h-full">
      <div className="p-6">
        <div className="flex items-center">
          <svg className="w-8 h-8 text-primary" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 4H4v16h16V4zm-2 14H6V6h12v12z"></path>
            <path d="M8 11h3v6H8zm5-4h3v10h-3z"></path>
          </svg>
          <h1 className="ml-2 text-xl font-bold text-darkText font-inter">BRIM CRM</h1>
        </div>
      </div>
      <nav className="mt-2 flex-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.name} href={item.href}>
              <div
                className={cn(
                  "flex items-center px-6 py-3 text-sm font-medium",
                  location === item.href
                    ? "text-primary bg-blue-50 border-l-4 border-primary"
                    : "text-gray-700 hover:bg-gray-50 border-l-4 border-transparent"
                )}
              >
                <Icon className="h-5 w-5 mr-3" />
                {item.name}
              </div>
            </Link>
          );
        })}
      </nav>
      
      {currentUser && (
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center">
            <Avatar className="h-8 w-8">
              <AvatarImage src={currentUser.avatarUrl || ""} alt={currentUser.name} />
              <AvatarFallback>
                {currentUser.name.split(" ").map((n: string) => n[0]).join("").toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-700">{currentUser.name}</p>
              <p className="text-xs text-gray-500">{currentUser.role}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
