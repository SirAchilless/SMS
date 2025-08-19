import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { Badge } from "@/components/ui/badge";
import { Plus, TrendingUp, TrendingDown, Receipt } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { format } from "date-fns";

const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.string().min(1, "Amount is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().optional(),
  transactionDate: z.string().min(1, "Date is required"),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

export default function TransactionList() {
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: transactions, isLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const { data: unpaidInvoices, isLoading: isLoadingInvoices } = useQuery({
    queryKey: ["/api/vendor-invoices/unpaid"],
  });

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      amount: "",
      description: "",
      category: "",
      transactionDate: new Date().toISOString().split('T')[0],
    },
  });

  const createTransactionMutation = useMutation({
    mutationFn: async (data: TransactionFormValues) => {
      const cleanData = {
        ...data,
        amount: parseFloat(data.amount),
        category: data.category || undefined,
      };
      await apiRequest("POST", "/api/transactions", cleanData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Transaction created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setShowTransactionForm(false);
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
        description: "Failed to create transaction",
        variant: "destructive",
      });
    },
  });

  const payInvoiceMutation = useMutation({
    mutationFn: async ({ invoiceId, paymentAmount, paymentMethod = "bank_transfer", notes }: {
      invoiceId: string;
      paymentAmount?: number;
      paymentMethod?: string;
      notes?: string;
    }) => {
      await apiRequest("POST", `/api/vendor-invoices/${invoiceId}/pay`, {
        paymentAmount,
        paymentMethod,
        notes,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Invoice payment recorded successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-invoices/unpaid"] });
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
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
        description: "Failed to record invoice payment",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  const onSubmit = (data: TransactionFormValues) => {
    createTransactionMutation.mutate(data);
  };

  // Split transactions into income and expenses
  const recentIncome = (transactions as any[] | undefined)?.filter((t: any) => t.type === 'income').slice(0, 5) || [];
  const recentExpenses = (transactions as any[] | undefined)?.filter((t: any) => t.type === 'expense').slice(0, 5) || [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, i) => (
          <Card key={i} className="bg-white rounded-xl shadow-sm animate-pulse">
            <CardContent className="p-6">
              <div className="h-64 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Income */}
        <Card className="bg-white rounded-xl shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-apple-green" />
                Recent Income
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-apple-blue hover:bg-apple-blue hover:bg-opacity-10">
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentIncome.map((income: any) => (
                <div key={income.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-apple-green bg-opacity-10 rounded-lg flex items-center justify-center mr-3">
                      <TrendingUp className="w-4 h-4 text-apple-green" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{income.description}</p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(income.transactionDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-apple-green">
                    +{formatCurrency(Number(income.amount))}
                  </span>
                </div>
              ))}
              
              {recentIncome.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No income transactions yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Recent Expenses */}
        <Card className="bg-white rounded-xl shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-apple-red" />
                Recent Expenses
              </CardTitle>
              <Button 
                onClick={() => setShowTransactionForm(true)}
                className="bg-apple-blue text-white hover:bg-blue-600"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Expense
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentExpenses.map((expense: any) => (
                <div key={expense.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-apple-red bg-opacity-10 rounded-lg flex items-center justify-center mr-3">
                      <Receipt className="w-4 h-4 text-apple-red" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{expense.description}</p>
                      <p className="text-xs text-gray-500">
                        {expense.category && (
                          <Badge variant="secondary" className="mr-2 text-xs">
                            {expense.category.replace('_', ' ')}
                          </Badge>
                        )}
                        {format(new Date(expense.transactionDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-apple-red">
                    -{formatCurrency(Number(expense.amount))}
                  </span>
                </div>
              ))}
              
              {recentExpenses.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No expense transactions yet</p>
                  <Button 
                    onClick={() => setShowTransactionForm(true)}
                    variant="outline"
                    className="mt-4"
                  >
                    Add First Expense
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Unpaid Vendor Invoices */}
      {unpaidInvoices && unpaidInvoices.length > 0 && (
        <Card className="bg-white rounded-xl shadow-sm mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-orange-500" />
              Pending Vendor Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {unpaidInvoices.map((invoice: any) => (
                <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-orange-500 bg-opacity-10 rounded-lg flex items-center justify-center mr-3">
                      <Receipt className="w-4 h-4 text-orange-500" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Invoice #{invoice.invoiceNumber}</p>
                      <p className="text-xs text-gray-500">
                        {invoice.vendor?.name} • Due: {format(new Date(invoice.dueDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-orange-600">
                        {formatCurrency(Number(invoice.totalAmount) - Number(invoice.paidAmount || 0))}
                      </p>
                      <p className="text-xs text-gray-500">due</p>
                    </div>
                    <Button
                      onClick={() => payInvoiceMutation.mutate({ 
                        invoiceId: invoice.id,
                        paymentAmount: Number(invoice.totalAmount) - Number(invoice.paidAmount || 0),
                        notes: `Full payment for invoice ${invoice.invoiceNumber}`
                      })}
                      disabled={payInvoiceMutation.isPending}
                      className="bg-apple-blue text-white hover:bg-blue-600 text-xs px-3 py-1"
                      size="sm"
                      data-testid={`button-pay-invoice-${invoice.id}`}
                    >
                      {payInvoiceMutation.isPending ? "Processing..." : "Pay Now"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={showTransactionForm} onOpenChange={setShowTransactionForm}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Transaction</DialogTitle>
            <DialogDescription>
              Record a new financial transaction for your business.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="income">Income</SelectItem>
                        <SelectItem value="expense">Expense</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Office supplies, Equipment repair" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="transactionDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category (for expenses)</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="salaries">Salaries</SelectItem>
                        <SelectItem value="utilities">Utilities</SelectItem>
                        <SelectItem value="supplies">Supplies</SelectItem>
                        <SelectItem value="rent">Rent</SelectItem>
                        <SelectItem value="marketing">Marketing</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowTransactionForm(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-apple-blue hover:bg-blue-600"
                  disabled={createTransactionMutation.isPending}
                >
                  {createTransactionMutation.isPending ? "Creating..." : "Create Transaction"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
