import { useLocation, Link } from "wouter";
import { cn } from "@/lib/utils";
import {
  HomeIcon,
  UsersIcon,
  Store,
  ChartBarIcon,
  Heading6,
  LayoutListIcon,
  LogOutIcon,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Navigation items
const navigation = [
  { name: "Dashboard", href: "/", icon: HomeIcon },
  { name: "People", href: "/people", icon: UsersIcon },
  { name: "Deals", href: "/deals", icon: Store },
  { name: "Pipeline", href: "/pipeline", icon: LayoutListIcon },
  { name: "Reports", href: "/reports", icon: ChartBarIcon },
  { name: "Settings", href: "/settings", icon: Heading6, requireManager: true },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();

  // Filter navigation items based on user role
  const filteredNavigation = navigation.filter(item => {
    if (item.requireManager) {
      return user?.role === "manager";
    }
    return true;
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
        {filteredNavigation.map((item) => {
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
      
      {user ? (
        <div className="p-4 border-t border-gray-200">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full flex items-center justify-start p-2 hover:bg-gray-100 rounded-md">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatarUrl} alt={`${user.firstName} ${user.lastName}`} />
                  <AvatarFallback>
                    {user.firstName[0]}{user.lastName[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="ml-3 text-left">
                  <p className="text-sm font-medium text-gray-700">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Link href="/settings">
                  Profile Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                className="text-red-600 focus:text-red-600"
              >
                {logoutMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging out...
                  </>
                ) : (
                  <>
                    <LogOutIcon className="mr-2 h-4 w-4" />
                    Logout
                  </>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center text-yellow-600">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span className="text-xs">Not logged in</span>
          </div>
        </div>
      )}
    </div>
  );
}
