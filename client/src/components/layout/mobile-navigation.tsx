import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { 
  BarChart3, 
  Calendar, 
  Users, 
  UserCheck, 
  Scissors, 
  Package,
  DollarSign, 
  TrendingUp,
  LogOut
} from "lucide-react";

const allNavigation = [
  { name: "Dashboard", href: "/", icon: BarChart3, roles: ['admin'] },
  { name: "Appointments", href: "/appointments", icon: Calendar, roles: ['admin', 'staff'] },
  { name: "Customers", href: "/customers", icon: Users, roles: ['admin', 'staff'] },
  { name: "Staff", href: "/staff", icon: UserCheck, roles: ['admin'] },
  { name: "Services", href: "/services", icon: Scissors, roles: ['admin', 'staff'] },
  { name: "Inventory", href: "/inventory", icon: Package, roles: ['admin'] },
  { name: "Finances", href: "/finances", icon: DollarSign, roles: ['admin'] },
  { name: "Reports", href: "/reports", icon: TrendingUp, roles: ['admin'] },
];

interface MobileNavigationProps {
  onClose: () => void;
}

export default function MobileNavigation({ onClose }: MobileNavigationProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Filter navigation based on user role
  const navigation = allNavigation.filter(item => 
    item.roles.includes((user as any)?.role || 'staff')
  );
  
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/auth/logout');
    },
    onSuccess: () => {
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      queryClient.clear();
      window.location.href = '/';
    },
    onError: () => {
      toast({
        title: "Logout Failed",
        description: "Could not log out. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
    onClose();
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Logo/Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-apple-blue rounded-xl flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-apple-dark">BarberPro</h1>
            <p className="text-sm text-gray-500">Management System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          return (
            <Link key={item.name} href={item.href}>
              <a
                onClick={onClose}
                className={cn(
                  "flex items-center space-x-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-apple-blue text-white shadow-md"
                    : "text-gray-700 hover:bg-gray-100 hover:text-apple-blue"
                )}
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </a>
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-gray-100">
        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            <p className="font-medium">{(user as any)?.firstName || 'User'}</p>
            <p className="text-xs text-gray-500 capitalize">{(user as any)?.role || 'Staff'} Account</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="w-full justify-start text-gray-700 hover:text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4 mr-2" />
            {logoutMutation.isPending ? 'Signing out...' : 'Sign out'}
          </Button>
        </div>
      </div>
    </div>
  );
}