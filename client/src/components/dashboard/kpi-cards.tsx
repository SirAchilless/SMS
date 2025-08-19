import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Calendar, UserCheck, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useEffect } from "react";

interface DashboardMetrics {
  todayRevenue: number;
  todayAppointments: number;
  newCustomersThisWeek: number;
  monthlyProfit: number;
}

interface FootfallMetrics {
  totalCustomers: number;
  returningCustomers: number;
  weeklyFootfall: number;
  customerRetentionRate: number;
}

export default function KpiCards() {
  const { toast } = useToast();

  const { data: metrics, isLoading, error } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard/metrics"],
  });

  const { data: footfallMetrics, isLoading: footfallLoading } = useQuery<FootfallMetrics>({
    queryKey: ["/api/dashboard/footfall-metrics"],
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading || footfallLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="bg-white rounded-xl shadow-sm animate-pulse">
            <CardContent className="p-4 lg:p-6">
              <div className="h-16 lg:h-20 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-gray-500 text-xs lg:text-sm">Total Customers</p>
              <p className="text-xl lg:text-2xl font-bold text-apple-blue truncate">
                {footfallMetrics?.totalCustomers || 0}
              </p>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-apple-blue bg-opacity-10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 lg:w-6 lg:h-6 text-apple-blue" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-gray-500 text-xs lg:text-sm">Today's Appointments</p>
              <p className="text-xl lg:text-2xl font-bold text-apple-blue truncate">
                {metrics?.todayAppointments || 0}
              </p>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-apple-blue bg-opacity-10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Calendar className="w-5 h-5 lg:w-6 lg:h-6 text-apple-blue" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-gray-500 text-xs lg:text-sm">Weekly Footfall</p>
              <p className="text-xl lg:text-2xl font-bold text-apple-orange truncate">
                {footfallMetrics?.weeklyFootfall || 0}
              </p>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-apple-orange bg-opacity-10 rounded-xl flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 lg:w-6 lg:h-6 text-apple-orange" />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">Last 7 days</p>
        </CardContent>
      </Card>
      
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Customer Retention</p>
              <p className="text-2xl font-bold text-apple-green">
                {footfallMetrics?.customerRetentionRate || 0}%
              </p>
            </div>
            <div className="w-12 h-12 bg-apple-green bg-opacity-10 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-apple-green" />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {footfallMetrics?.returningCustomers || 0} returning customers
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
