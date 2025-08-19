import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { VendorInvoice } from "@shared/schema";

const paymentSchema = z.object({
  paymentAmount: z.coerce.number().min(0.01, "Payment amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "upi", "credit_card"], {
    errorMap: () => ({ message: "Please select a payment method" })
  }),
  notes: z.string().optional(),
});

type PaymentFormData = z.infer<typeof paymentSchema>;

interface VendorPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: VendorInvoice | null;
}

export default function VendorPaymentDialog({ open, onOpenChange, invoice }: VendorPaymentDialogProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentAmount: 0,
      notes: "",
    },
  });

  // Set default payment amount when invoice changes
  useEffect(() => {
    if (invoice) {
      const remainingAmount = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount || "0");
      form.setValue("paymentAmount", remainingAmount);
      form.setValue("notes", `Payment for invoice ${invoice.invoiceNumber}`);
    }
  }, [invoice, form]);

  const paymentMutation = useMutation({
    mutationFn: async (data: PaymentFormData) => {
      if (!invoice) throw new Error("No invoice selected");
      return apiRequest("POST", `/api/vendor-invoices/${invoice.id}/pay`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/vendor-invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vendor-invoices/unpaid'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      form.reset();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to record payment",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (data: PaymentFormData) => {
    setLoading(true);
    try {
      await paymentMutation.mutateAsync(data);
    } finally {
      setLoading(false);
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash': return 'Cash';
      case 'upi': return 'UPI';
      case 'credit_card': return 'Credit Card';
      default: return method;
    }
  };

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  if (!invoice) return null;

  const remainingAmount = parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount || "0");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>
            Record payment for invoice #{invoice.invoiceNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Invoice Summary */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium text-gray-700">Total Amount</div>
                <div className="text-lg font-bold text-gray-900">
                  {formatCurrency(invoice.totalAmount)}
                </div>
              </div>
              <div>
                <div className="font-medium text-gray-700">Paid Amount</div>
                <div className="text-lg font-bold text-green-600">
                  {formatCurrency(invoice.paidAmount || "0")}
                </div>
              </div>
              <div className="col-span-2">
                <div className="font-medium text-gray-700">Remaining Amount</div>
                <div className="text-lg font-bold text-red-600">
                  {formatCurrency(remainingAmount)}
                </div>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="paymentAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={remainingAmount}
                        placeholder="Enter payment amount"
                        {...field}
                        data-testid="input-payment-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-payment-method">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cash">
                          💵 Cash
                        </SelectItem>
                        <SelectItem value="upi">
                          📱 UPI
                        </SelectItem>
                        <SelectItem value="credit_card">
                          💳 Credit Card
                        </SelectItem>
                      </SelectContent>
                    </Select>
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
                      <Textarea
                        placeholder="Add payment notes..."
                        rows={3}
                        {...field}
                        data-testid="textarea-payment-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  data-testid="button-cancel-payment"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading || paymentMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                  data-testid="button-record-payment"
                >
                  {loading ? "Recording..." : "Record Payment"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}