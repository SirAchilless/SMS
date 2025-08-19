import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";


import { format, startOfDay, isSameDay, addDays, subDays } from "date-fns";
import { CalendarIcon, Clock, User, Scissors, DollarSign, Receipt, Plus, Edit, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AppointmentForm from "./appointment-form";
import BillingDialog from "./billing-dialog";

export default function AppointmentCalendar() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [showBillingDialog, setShowBillingDialog] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const dateString = format(selectedDate, 'yyyy-MM-dd');

  const { data: appointments, isLoading } = useQuery({
    queryKey: ["/api/appointments/date", dateString],
  });

  // Type appointments properly
  const typedAppointments = appointments as any[] | undefined;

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

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  // Update appointment status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (data: { appointmentId: string; status: string }) => {
      const response = await fetch(`/api/appointments/${data.appointmentId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ status: data.status })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update appointment status');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/date", dateString] });
      toast({
        title: "Success",
        description: "Appointment status updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update appointment status",
        variant: "destructive",
      });
    }
  });

  const handleStatusChange = (appointment: any, newStatus: string) => {
    updateStatusMutation.mutate({ appointmentId: appointment.id, status: newStatus });
  };

  const handleCreateBilling = (appointment: any) => {
    setSelectedAppointment(appointment);
    setShowBillingDialog(true);
  };

  return (
    <div className="w-full">
      {/* Appointments List */}
      <div className="w-full">
        <Card className="bg-white rounded-xl shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <CardTitle className="text-lg lg:text-xl">Appointments for</CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDate(subDays(selectedDate, 1))}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-2 text-apple-blue font-medium px-2 lg:px-3">
                    <CalendarIcon className="w-4 h-4" />
                    <span className="text-sm lg:text-base">
                      {format(selectedDate, 'MMM d, yyyy')}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <Button 
                onClick={() => setShowAppointmentForm(true)}
                className="bg-apple-blue hover:bg-blue-600"
                data-testid="add-appointment-btn"
              >
                Add Appointment
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse"></div>
                ))}
              </div>
            ) : typedAppointments && typedAppointments.length > 0 ? (
              <div className="space-y-4">
                {typedAppointments.map((appointment: any) => (
                  <div key={appointment.id} className="border border-gray-100 rounded-lg p-4 hover:shadow-sm transition-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-apple-blue" />
                        <span className="font-medium text-apple-blue">
                          {appointment.appointmentTime}
                        </span>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">
                            {appointment.customer.firstName} {appointment.customer.lastName}
                          </p>
                          <p className="text-xs text-gray-500">Customer</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Scissors className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{appointment.service.name}</p>
                          <p className="text-xs text-gray-500 truncate">with {appointment.staff.firstName}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-apple-green">
                            {formatCurrency(Number(appointment.price))}
                          </p>
                          <p className="text-xs text-gray-500">Price</p>
                        </div>
                      </div>
                    </div>
                    
                    {appointment.notes && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <p className="text-sm text-gray-600">{appointment.notes}</p>
                      </div>
                    )}
                    
                    {/* Action buttons */}
                    <div className="mt-3 pt-3 border-t border-gray-100 flex gap-2 flex-wrap">
                      {appointment.status === 'scheduled' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(appointment, 'confirmed')}
                          disabled={updateStatusMutation.isPending}
                        >
                          Confirm
                        </Button>
                      )}
                      
                      {(appointment.status === 'confirmed' || appointment.status === 'scheduled') && (
                        <Button
                          size="sm"
                          onClick={() => handleStatusChange(appointment, 'in_progress')}
                          disabled={updateStatusMutation.isPending}
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                        >
                          Start Service
                        </Button>
                      )}
                      
                      {appointment.status === 'in_progress' && (
                        <Button
                          size="sm"
                          onClick={() => handleStatusChange(appointment, 'completed')}
                          disabled={updateStatusMutation.isPending}
                          className="bg-green-500 hover:bg-green-600 text-white"
                        >
                          Complete Service
                        </Button>
                      )}
                      
                      {appointment.status === 'completed' && (
                        <Button
                          size="sm"
                          onClick={() => handleCreateBilling(appointment)}
                          className="bg-apple-blue hover:bg-blue-600 text-white"
                        >
                          <Receipt className="w-4 h-4 mr-1" />
                          Create Billing
                        </Button>
                      )}
                      
                      {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(appointment, 'cancelled')}
                          disabled={updateStatusMutation.isPending}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <CalendarIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No appointments scheduled for this date</p>
                <Button 
                  onClick={() => setShowAppointmentForm(true)}
                  variant="outline"
                  className="mt-4"
                >
                  Schedule First Appointment
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AppointmentForm 
        open={showAppointmentForm}
        onOpenChange={setShowAppointmentForm}
        selectedDate={selectedDate}
      />
      
      {selectedAppointment && (
        <BillingDialog 
          open={showBillingDialog}
          onOpenChange={setShowBillingDialog}
          appointment={selectedAppointment}
        />
      )}
    </div>
  );
}
