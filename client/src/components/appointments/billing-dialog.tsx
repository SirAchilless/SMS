import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, User, Scissors, DollarSign, Receipt, Calendar, Hash } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface BillingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: any;
}

// Schema for adding additional services to billing
const billingServiceSchema = z.object({
  serviceId: z.string().min(1, "Service is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
});

type BillingServiceFormValues = z.infer<typeof billingServiceSchema>;

export default function BillingDialog({ open, onOpenChange, appointment }: BillingDialogProps) {
  const [additionalServices, setAdditionalServices] = useState<Array<{ serviceId: string; quantity: number; service?: any }>>([]);
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Generate billing number
  const generateBillingNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const time = String(Date.now()).slice(-4);
    return `BILL-${year}${month}${day}-${time}`;
  };

  const billingNumber = generateBillingNumber();
  const billingDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Fetch all services for additional services dropdown
  const { data: services } = useQuery({
    queryKey: ["/api/services"],
  });

  const form = useForm<BillingServiceFormValues>({
    resolver: zodResolver(billingServiceSchema),
    defaultValues: {
      serviceId: "",
      quantity: 1,
    },
  });

  // Create billing mutation
  const createBillingMutation = useMutation({
    mutationFn: async (billingData: any) => {
      const response = await fetch('/api/billing/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(billingData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create billing');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/date"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/billed"] });
      toast({
        title: "Success",
        description: "Billing created and income recorded successfully",
      });
      onOpenChange(false);
      setAdditionalServices([]);
      setPaymentMethod("cash");
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create billing",
        variant: "destructive",
      });
    },
  });

  const onAddService = (values: BillingServiceFormValues) => {
    const service = (services as any[])?.find(s => s.id === values.serviceId);
    if (service) {
      const existingIndex = additionalServices.findIndex(s => s.serviceId === values.serviceId);
      if (existingIndex >= 0) {
        // Update quantity if service already exists
        const updated = [...additionalServices];
        updated[existingIndex].quantity += values.quantity;
        setAdditionalServices(updated);
      } else {
        // Add new service
        setAdditionalServices(prev => [
          ...prev,
          { serviceId: values.serviceId, quantity: values.quantity, service }
        ]);
      }
      form.reset();
      toast({
        title: "Service Added",
        description: `${service.name} added to billing`,
      });
    }
  };

  const removeService = (index: number) => {
    setAdditionalServices(prev => prev.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    const appointmentPrice = Number(appointment?.price || 0);
    const additionalTotal = additionalServices.reduce((sum, item) => {
      const servicePrice = Number(item.service?.price || 0);
      return sum + (servicePrice * item.quantity);
    }, 0);
    return appointmentPrice + additionalTotal;
  };

  const handleCreateBilling = () => {
    const billingData = {
      appointmentId: appointment.id,
      customerId: appointment.customerId,
      billingNumber: billingNumber,
      additionalServices: additionalServices.map(item => ({
        serviceId: item.serviceId,
        quantity: item.quantity,
        price: item.service?.price || 0
      })),
      totalAmount: calculateTotal(),
      billingDate: new Date().toISOString().split('T')[0],
      paymentMethod: paymentMethod
    };

    createBillingMutation.mutate(billingData);
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create Billing</DialogTitle>
          <DialogDescription>
            Generate billing for completed appointment and record income.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Billing Information */}
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-blue-700 flex items-center gap-2">
                <Receipt className="w-4 h-4" />
                Billing Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Hash className="w-4 h-4 text-blue-600" />
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500">Billing Number</span>
                    <span className="text-sm font-mono font-semibold text-blue-700">
                      {billingNumber}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500">Billing Date</span>
                    <span className="text-sm font-medium text-blue-700">
                      {billingDate}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appointment Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Appointment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">
                    {appointment?.customer?.firstName} {appointment?.customer?.lastName}
                  </span>
                </div>
                <Badge className="bg-green-100 text-green-800">Completed</Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">{appointment?.service?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium">
                    {formatCurrency(Number(appointment?.price || 0))}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Add Additional Services */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Additional Services</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onAddService)} className="space-y-4">
                  <div className="flex gap-2">
                    <FormField
                      control={form.control}
                      name="serviceId"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormLabel className="sr-only">Service</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select additional service" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {(services as any[])?.map((service) => (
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
                    
                    <FormField
                      control={form.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem className="w-24">
                          <FormLabel className="sr-only">Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Qty" 
                              min="1"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <Button type="submit" size="sm" className="px-3">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </form>
              </Form>

              {/* Additional Services List */}
              {additionalServices.length > 0 && (
                <div className="mt-4 space-y-2">
                  <Separator />
                  {additionalServices.map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{item.service?.name}</span>
                        <Badge variant="outline" className="text-xs">
                          x{item.quantity}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {formatCurrency(Number(item.service?.price) * item.quantity)}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeService(index)}
                          className="h-6 w-6 p-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Payment Method</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Total */}
          <Card className="bg-gray-50">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Total Amount</span>
                <span className="text-lg font-bold text-apple-green">
                  {formatCurrency(calculateTotal())}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateBilling}
              disabled={createBillingMutation.isPending}
              className="bg-apple-blue hover:bg-blue-600"
            >
              <Receipt className="w-4 h-4 mr-2" />
              {createBillingMutation.isPending ? "Creating..." : "Create Billing"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

