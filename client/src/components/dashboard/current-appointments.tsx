import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Clock, User, Scissors, CalendarIcon, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function CurrentAppointments() {
  const { data: appointments, isLoading } = useQuery({
    queryKey: ["/api/appointments"],
  });

  // Filter for active appointments that haven't been billed
  const activeAppointments = (appointments as any[] | undefined)?.filter((apt: any) => 
    !apt.isBilled && 
    apt.status !== 'cancelled' && 
    apt.status !== 'no_show'
  ) || [];
  
  const typedAppointments = activeAppointments.slice(0, 3);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-orange-100 text-orange-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no_show': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Active Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white rounded-xl shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-apple-blue" />
            Active Appointments
          </CardTitle>
          <Link href="/appointments">
            <Button variant="outline" size="sm" className="gap-2">
              View All
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {typedAppointments.length > 0 ? (
          <div className="space-y-3">
            {typedAppointments.map((appointment: any) => (
              <div key={appointment.id} className="border border-gray-100 rounded-lg p-3 hover:shadow-sm transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-apple-blue" />
                    <span className="font-medium text-apple-blue text-sm">
                      {format(new Date(appointment.appointmentDate + 'T' + appointment.appointmentTime), 'MMM dd, HH:mm')}
                    </span>
                  </div>
                  <Badge className={`${getStatusColor(appointment.status)} text-xs`}>
                    {appointment.status.replace('_', ' ')}
                  </Badge>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-3 h-3 text-gray-500 flex-shrink-0" />
                    <span className="font-medium truncate">
                      {appointment.customer.firstName} {appointment.customer.lastName}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Scissors className="w-3 h-3 text-gray-500 flex-shrink-0" />
                    <span className="text-gray-600 truncate">
                      {appointment.service.name}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <CalendarIcon className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p className="text-sm">No active appointments</p>
            <Link href="/appointments">
              <Button variant="outline" size="sm" className="mt-3">
                Schedule Appointment
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}