import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, addDays } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Search, Phone, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

const appointmentSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  staffId: z.string().min(1, "Staff member is required"),
  serviceId: z.string().min(1, "Service is required"),
  appointmentDate: z.string().min(1, "Date is required"),
  appointmentTime: z.string().min(1, "Time is required"),
  notes: z.string().optional(),
  price: z.string().min(1, "Price is required"),
});

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

interface AppointmentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date;
}

export default function AppointmentForm({ open, onOpenChange, selectedDate }: AppointmentFormProps) {
  const [date, setDate] = useState<Date | undefined>(selectedDate);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      customerId: "",
      staffId: "",
      serviceId: "",
      appointmentDate: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : "",
      appointmentTime: "",
      notes: "",
      price: "",
    },
  });

  // Fetch data for dropdowns
  const { data: customers } = useQuery({
    queryKey: ["/api/customers"],
    enabled: open,
  });

  // Filter customers based on search term (phone number prioritized)
  const filteredCustomers = (customers as any[] | undefined)?.filter((customer: any) => {
    if (!customerSearchTerm) return true;
    const searchLower = customerSearchTerm.toLowerCase();
    return (
      customer.phone?.includes(customerSearchTerm) || // Exact phone match
      `${customer.firstName} ${customer.lastName}`.toLowerCase().includes(searchLower) ||
      customer.email?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const { data: staff } = useQuery({
    queryKey: ["/api/staff"],
    enabled: open,
  });

  // Filter to show only active staff members
  const activeStaff = (staff as any[] | undefined)?.filter((member: any) => member.isActive !== false) || [];

  const { data: services } = useQuery({
    queryKey: ["/api/services"],
    enabled: open,
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async (data: AppointmentFormValues) => {
      await apiRequest("POST", "/api/appointments", {
        ...data,
        price: parseFloat(data.price),
      });
      return data; // Return the data so we can use it in onSuccess
    },
    onSuccess: (_, data) => {
      toast({
        title: "Success",
        description: "Appointment created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/date", data.appointmentDate] });
      // Also invalidate today's appointments cache for dashboard refresh
      const today = new Date().toISOString().split('T')[0];
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/date", today] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setCustomerSearchTerm("");
      setSelectedCustomer(null);
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create appointment",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AppointmentFormValues) => {
    createAppointmentMutation.mutate(data);
  };

  // Close popover when dialog opens/closes and reset customer search
  const handleDialogChange = (newOpen: boolean) => {
    if (!newOpen) {
      setIsPopoverOpen(false); // Close popover when dialog closes
      setCustomerSearchTerm("");
      setShowCustomerDropdown(false);
      setSelectedCustomer(null);
    }
    onOpenChange(newOpen);
  };

  // Close dropdown when clicking outside
  const handleClickOutside = () => {
    setShowCustomerDropdown(false);
  };

  // Update form when selected service changes
  const handleServiceChange = (serviceId: string) => {
    const service = (services as any[] | undefined)?.find((s: any) => s.id === serviceId);
    if (service) {
      form.setValue("price", service.price.toString());
    }
  };

  // Format currency in INR
  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  // Get current date in IST timezone
  const getISTDate = () => {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC+5:30
    return new Date(now.getTime() + istOffset);
  };

  // Format date for IST display
  const formatDateForIST = (date: Date) => {
    return toZonedTime(date, 'Asia/Kolkata');
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>New Appointment</DialogTitle>
          <DialogDescription>
            Schedule a new appointment for a customer.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="customerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="Search by phone number or name..."
                          value={customerSearchTerm}
                          onChange={(e) => {
                            setCustomerSearchTerm(e.target.value);
                            setShowCustomerDropdown(true);
                            if (!e.target.value) {
                              setSelectedCustomer(null);
                              field.onChange("");
                            }
                          }}
                          onFocus={() => setShowCustomerDropdown(true)}
                          className="pl-10"
                        />
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      </div>
                    </FormControl>
                    
                    {showCustomerDropdown && customerSearchTerm && (
                      <>
                        <div 
                          className="fixed inset-0 z-40" 
                          onClick={handleClickOutside}
                        />
                        <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                          {filteredCustomers.length > 0 ? (
                            filteredCustomers.map((customer: any) => (
                              <div
                                key={customer.id}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                                onClick={() => {
                                  setSelectedCustomer(customer);
                                  setCustomerSearchTerm(`${customer.firstName} ${customer.lastName}`);
                                  setShowCustomerDropdown(false);
                                  field.onChange(customer.id);
                                }}
                              >
                                <div className="flex items-center space-x-2">
                                  <User className="h-4 w-4 text-gray-400" />
                                  <div>
                                    <p className="font-medium text-sm">
                                      {customer.firstName} {customer.lastName}
                                    </p>
                                    {customer.phone && (
                                      <div className="flex items-center space-x-1">
                                        <Phone className="h-3 w-3 text-gray-400" />
                                        <p className="text-xs text-gray-500">{customer.phone}</p>
                                      </div>
                                    )}
                                    {customer.email && (
                                      <p className="text-xs text-gray-500">{customer.email}</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="px-3 py-2 text-sm text-gray-500">
                              No customers found. Try searching by phone number.
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="staffId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Staff Member</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select staff member" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {activeStaff.map((member: any) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.firstName} {member.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="serviceId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      handleServiceChange(value);
                    }} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a service" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(services as any[] | undefined)?.map((service: any) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name} - {formatCurrency(Number(service.price))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="appointmentDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date</FormLabel>
                    <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className="w-full pl-3 text-left font-normal"
                          >
                            {field.value ? (
                              format(new Date(field.value), "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent 
                        className="w-auto p-0 z-[9999]" 
                        align="center" 
                        side="bottom" 
                        sideOffset={8}
                        onEscapeKeyDown={() => setIsPopoverOpen(false)}
                        onPointerDownOutside={() => setIsPopoverOpen(false)}
                      >
                        <Calendar
                          mode="single"
                          selected={field.value ? new Date(field.value) : undefined}
                          onSelect={(date) => {
                            if (date) {
                              // Convert to IST and format
                              const istDate = formatDateForIST(date);
                              field.onChange(format(istDate, 'yyyy-MM-dd'));
                              setDate(istDate);
                              setIsPopoverOpen(false);
                            }
                          }}
                          disabled={(date) => {
                            const today = getISTDate();
                            const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                            return date < todayStart;
                          }}
                          initialFocus
                          className="rdp-calendar-single"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="appointmentTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-apple-blue hover:bg-blue-600"
                disabled={createAppointmentMutation.isPending}
              >
                {createAppointmentMutation.isPending ? "Creating..." : "Create Appointment"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
