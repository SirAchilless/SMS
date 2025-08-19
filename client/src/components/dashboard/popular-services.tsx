import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Scissors, BeerOff, Sparkles } from "lucide-react";

interface PopularService {
  serviceId: string;
  serviceName: string;
  bookings: number;
  revenue: number;
}

export default function PopularServices() {
  const { data: services, isLoading } = useQuery<PopularService[]>({
    queryKey: ["/api/dashboard/popular-services"],
  });

  if (isLoading) {
    return (
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Popular Services</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getServiceIcon = (serviceName: string) => {
    const name = serviceName.toLowerCase();
    if (name.includes('beard') || name.includes('trim')) {
      return <BeerOff className="w-4 h-4 text-apple-orange" />;
    }
    if (name.includes('wash') || name.includes('treatment')) {
      return <Sparkles className="w-4 h-4 text-apple-green" />;
    }
    return <Scissors className="w-4 h-4 text-apple-blue" />;
  };

  const getIconBgColor = (serviceName: string) => {
    const name = serviceName.toLowerCase();
    if (name.includes('beard') || name.includes('trim')) {
      return "bg-apple-orange bg-opacity-10";
    }
    if (name.includes('wash') || name.includes('treatment')) {
      return "bg-apple-green bg-opacity-10";
    }
    return "bg-apple-blue bg-opacity-10";
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  return (
    <Card className="bg-white rounded-xl shadow-sm">
      <CardHeader>
        <CardTitle>Popular Services</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {services?.map((service) => (
            <div key={service.serviceId} className="flex items-center justify-between">
              <div className="flex items-center">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${getIconBgColor(service.serviceName)}`}>
                  {getServiceIcon(service.serviceName)}
                </div>
                <div>
                  <p className="font-medium text-sm">{service.serviceName}</p>
                  <p className="text-xs text-gray-500">{service.bookings} bookings</p>
                </div>
              </div>
              <span className="text-sm font-semibold text-apple-green">
                {formatCurrency(service.revenue)}
              </span>
            </div>
          ))}
          
          {(!services || services.length === 0) && (
            <div className="text-center py-8 text-gray-500">
              <p>No service data available</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
