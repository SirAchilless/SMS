import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  BarChart3, 
  Calendar, 
  Users, 
  UserCheck, 
  Scissors, 
  Package,
  DollarSign, 
  TrendingUp 
} from "lucide-react";

const allNavigation = [
  { name: "Dashboard", href: "/", icon: BarChart3, roles: ['admin', 'staff'] },
  { name: "Appointments", href: "/appointments", icon: Calendar, roles: ['admin', 'staff'] },
  { name: "Customers", href: "/customers", icon: Users, roles: ['admin', 'staff'] },
  { name: "Staff", href: "/staff", icon: UserCheck, roles: ['admin'] },
  { name: "Services", href: "/services", icon: Scissors, roles: ['admin', 'staff'] },
  { name: "Inventory", href: "/inventory", icon: Package, roles: ['admin'] },
  { name: "Finances", href: "/finances", icon: DollarSign, roles: ['admin'] },
  { name: "Reports", href: "/reports", icon: TrendingUp, roles: ['admin'] },
];

export default function Sidebar() {
  const [location, navigate] = useLocation();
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
      // Clear user data and redirect to landing page
      queryClient.clear();
      // Force a complete page reload to ensure clean state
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
  };

  return (
    <div className="w-64 bg-white shadow-sm border-r border-gray-200 flex flex-col">
      {/* Logo/Header */}
      <div className="p-4 lg:p-6 border-b border-gray-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 lg:w-10 lg:h-10 bg-apple-blue rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-apple-blue">BarberPro</h1>
            <p className="text-sm text-gray-500">Shop Management</p>
          </div>
        </div>
      </div>
      
      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={cn(
                    "flex items-center px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer",
                    isActive
                      ? "bg-apple-blue text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  )}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  <span>{item.name}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
      
      {/* User Profile */}
      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-apple-blue rounded-full flex items-center justify-center text-white font-semibold">
              BP
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-apple-dark">
                {(user as any)?.firstName || 'User'} {(user as any)?.lastName || ''}
              </p>
              <p className="text-xs text-gray-500 capitalize">
                {(user as any)?.role || 'Staff'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-apple-blue transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
