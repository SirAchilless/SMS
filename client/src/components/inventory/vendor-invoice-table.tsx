import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Textarea } from "@/components/ui/textarea";
import { Eye, Search, Plus, Trash2, Edit, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, isUnauthorizedError } from "@/lib/queryClient";
import VendorPaymentDialog from "./vendor-payment-dialog";

const invoiceSchema = z.object({
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  vendorId: z.string().min(1, "Vendor is required"),
  invoiceDate: z.string().min(1, "Invoice date is required"),
  dueDate: z.string().optional(),
  subtotal: z.coerce.string().min(1, "Subtotal is required"),
  taxAmount: z.coerce.string().optional(),
  totalAmount: z.coerce.string().min(1, "Total amount is required"),
  paidAmount: z.coerce.string().optional(),
  status: z.string().default('pending'),
  notes: z.string().optional(),
});

const invoiceItemSchema = z.object({
  inventoryItemId: z.string().optional(),
  itemName: z.string().min(1, "Item name is required"),
  description: z.string().optional(),
  sku: z.string().optional(),
  category: z.string().optional(),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.string().min(1, "Unit price is required"),
  totalPrice: z.coerce.string().min(1, "Total price is required"),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;
type InvoiceItemFormValues = z.infer<typeof invoiceItemSchema>;

interface VendorInvoiceTableProps {
  showForm: boolean;
  onShowFormChange: (show: boolean) => void;
}

export default function VendorInvoiceTable({ showForm, onShowFormChange }: VendorInvoiceTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItemFormValues[]>([]);
  const [viewingInvoice, setViewingInvoice] = useState<any | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<any | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<any | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: vendorInvoices, isLoading } = useQuery({
    queryKey: ["/api/vendor-invoices"],
  });

  const { data: vendors } = useQuery({
    queryKey: ["/api/vendors"],
  });

  const { data: inventoryItems } = useQuery({
    queryKey: ["/api/inventory"],
  });

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      invoiceNumber: "",
      vendorId: "",
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: "",
      subtotal: "",
      taxAmount: "0",
      totalAmount: "",
      paidAmount: "0",
      status: "pending",
      notes: "",
    },
  });

  const itemForm = useForm<InvoiceItemFormValues>({
    resolver: zodResolver(invoiceItemSchema),
    defaultValues: {
      inventoryItemId: "",
      itemName: "",
      description: "",
      sku: "",
      category: "",
      quantity: 1,
      unitPrice: "",
      totalPrice: "",
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: { invoice: InvoiceFormValues; items: InvoiceItemFormValues[] }) => {
      await apiRequest("POST", "/api/vendor-invoices", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor invoice created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      onShowFormChange(false);
      form.reset();
      setInvoiceItems([]);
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
        description: "Failed to create vendor invoice",
        variant: "destructive",
      });
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { invoice: InvoiceFormValues; items: InvoiceItemFormValues[] } }) => {
      await apiRequest("PUT", `/api/vendor-invoices/${id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor invoice updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      setEditingInvoice(null);
      onShowFormChange(false);
      form.reset();
      setInvoiceItems([]);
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
        description: "Failed to update vendor invoice",
        variant: "destructive",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, paidAmount }: { id: string; status: string; paidAmount?: string }) => {
      await apiRequest("PUT", `/api/vendor-invoices/${id}/status`, { status, paidAmount });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Invoice status updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-invoices"] });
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
        description: "Failed to update invoice status",
        variant: "destructive",
      });
    },
  });

  const filteredInvoices = (vendorInvoices as any[] | undefined)?.filter((invoice: any) =>
    invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.vendor?.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return "₹0.00";
    return new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(numAmount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'paid':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'overdue':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const addInvoiceItem = (data: InvoiceItemFormValues) => {
    // Ensure inventory item ID is included if an inventory item was selected
    const itemData = {
      ...data,
      inventoryItemId: data.inventoryItemId === "manual" ? undefined : data.inventoryItemId,
    };
    setInvoiceItems([...invoiceItems, itemData]);
    itemForm.reset();
  };

  const removeInvoiceItem = (index: number) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const calculateItemTotal = () => {
    const quantity = itemForm.watch("quantity") || 0;
    const unitPrice = parseFloat(itemForm.watch("unitPrice") || "0");
    const total = quantity * unitPrice;
    itemForm.setValue("totalPrice", total.toFixed(2));
  };

  const calculateInvoiceTotal = () => {
    const subtotal = invoiceItems.reduce((sum, item) => sum + parseFloat(item.totalPrice), 0);
    const taxAmount = parseFloat(form.watch("taxAmount") || "0");
    const total = subtotal + taxAmount;
    
    form.setValue("subtotal", subtotal.toFixed(2));
    form.setValue("totalAmount", total.toFixed(2));
  };

  const startEdit = (invoice: any) => {
    setEditingInvoice(invoice);
    form.reset({
      invoiceNumber: invoice.invoiceNumber,
      vendorId: invoice.vendorId,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || "",
      subtotal: invoice.subtotal,
      taxAmount: invoice.taxAmount || "0",
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount || "0",
      status: invoice.status,
      notes: invoice.notes || "",
    });
    setInvoiceItems(invoice.items || []);
    onShowFormChange(true);
  };

  const onSubmit = (data: InvoiceFormValues) => {
    if (invoiceItems.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one invoice item",
        variant: "destructive",
      });
      return;
    }

    // Recalculate totals before submitting
    const subtotal = invoiceItems.reduce((sum, item) => sum + parseFloat(item.totalPrice), 0);
    const taxAmount = parseFloat(data.taxAmount || "0");
    const total = subtotal + taxAmount;
    
    const invoiceData = {
      ...data,
      subtotal: subtotal.toFixed(2),
      totalAmount: total.toFixed(2),
    };

    if (editingInvoice) {
      updateInvoiceMutation.mutate({
        id: editingInvoice.id,
        data: {
          invoice: invoiceData,
          items: invoiceItems,
        },
      });
    } else {
      createInvoiceMutation.mutate({
        invoice: invoiceData,
        items: invoiceItems,
      });
    }
  };

  const handleInventoryItemSelect = (itemId: string) => {
    if (itemId === "manual") {
      // Clear the form for manual entry
      itemForm.setValue("inventoryItemId", "");
      itemForm.setValue("itemName", "");
      itemForm.setValue("sku", "");
      itemForm.setValue("category", "");
      itemForm.setValue("unitPrice", "");
      return;
    }
    
    const item = (inventoryItems as any[] | undefined)?.find(i => i.id === itemId);
    if (item) {
      itemForm.setValue("inventoryItemId", item.id);
      itemForm.setValue("itemName", item.name);
      itemForm.setValue("sku", item.sku || "");
      itemForm.setValue("category", item.category || "");
      itemForm.setValue("unitPrice", item.unitCost || "0");
      calculateItemTotal();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-apple-blue"></div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Search */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
              data-testid="input-search-invoices"
            />
          </div>
        </div>

        {/* Invoices Table */}
        <Card>
          <CardHeader>
            <CardTitle>Vendor Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice: any) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <div className="font-medium" data-testid={`text-invoice-number-${invoice.id}`}>
                        {invoice.invoiceNumber}
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-invoice-vendor-${invoice.id}`}>
                      {invoice.vendor?.name || "Unknown Vendor"}
                    </TableCell>
                    <TableCell data-testid={`text-invoice-date-${invoice.id}`}>
                      {formatDate(invoice.invoiceDate)}
                    </TableCell>
                    <TableCell data-testid={`text-invoice-due-${invoice.id}`}>
                      {invoice.dueDate ? formatDate(invoice.dueDate) : "-"}
                    </TableCell>
                    <TableCell data-testid={`text-invoice-amount-${invoice.id}`}>
                      {formatCurrency(invoice.totalAmount)}
                    </TableCell>
                    <TableCell data-testid={`text-invoice-paid-${invoice.id}`}>
                      {formatCurrency(invoice.paidAmount || 0)}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={getStatusVariant(invoice.status)}
                        data-testid={`badge-invoice-status-${invoice.id}`}
                      >
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setViewingInvoice(invoice)}
                          data-testid={`button-view-invoice-${invoice.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => startEdit(invoice)}
                          data-testid={`button-edit-invoice-${invoice.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        {invoice.status === 'pending' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setPaymentInvoice(invoice)}
                            data-testid={`button-record-payment-${invoice.id}`}
                          >
                            <CreditCard className="w-4 h-4 mr-1" />
                            Record Payment
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {filteredInvoices.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No vendor invoices found
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Invoice Dialog */}
      <Dialog 
        open={showForm} 
        onOpenChange={(open) => {
          if (!open) {
            onShowFormChange(false);
            setEditingInvoice(null);
            form.reset();
            setInvoiceItems([]);
          }
        }}
      >
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingInvoice ? "Edit Vendor Invoice" : "Record Vendor Invoice"}
            </DialogTitle>
            <DialogDescription>
              {editingInvoice 
                ? "Update the invoice details and items."
                : "Record a new invoice from a vendor with item details."
              }
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoiceNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Number *</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="INV-001"
                          data-testid="input-invoice-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="vendorId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vendor *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-vendor">
                            <SelectValue placeholder="Select vendor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(vendors as any[] | undefined)?.map((vendor) => (
                            <SelectItem key={vendor.id} value={vendor.id}>
                              {vendor.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoiceDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Date *</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="date"
                          data-testid="input-invoice-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="date"
                          data-testid="input-due-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Invoice Items Section */}
              <div className="border rounded-lg p-4">
                <h3 className="text-lg font-medium mb-4">Invoice Items</h3>
                
                {/* Add Item Form */}
                <div className="space-y-4 mb-4">
                  {/* First row - Item selection */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Select 
                      onValueChange={(value) => {
                        itemForm.setValue("inventoryItemId", value);
                        handleInventoryItemSelect(value);
                      }}
                    >
                      <SelectTrigger data-testid="select-inventory-item">
                        <SelectValue placeholder="Select item or Manual Entry" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manual">Manual Entry</SelectItem>
                        {(inventoryItems as any[] | undefined)?.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name} ({item.sku || 'No SKU'})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Input
                      placeholder="Item name"
                      value={itemForm.watch("itemName") || ""}
                      onChange={(e) => itemForm.setValue("itemName", e.target.value)}
                      data-testid="input-item-name"
                    />

                    <Input
                      placeholder="Description (optional)"
                      value={itemForm.watch("description") || ""}
                      onChange={(e) => itemForm.setValue("description", e.target.value)}
                      data-testid="input-item-description"
                    />
                  </div>

                  {/* Second row - SKU, Category, Quantity, Price */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <Input
                      placeholder="SKU (optional)"
                      value={itemForm.watch("sku") || ""}
                      onChange={(e) => itemForm.setValue("sku", e.target.value)}
                      data-testid="input-item-sku"
                    />

                    <Select 
                      value={itemForm.watch("category") || ""}
                      onValueChange={(value) => itemForm.setValue("category", value)}
                    >
                      <SelectTrigger data-testid="select-item-category">
                        <SelectValue placeholder="Category (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Category</SelectItem>
                        <SelectItem value="hair_care">Hair Care</SelectItem>
                        <SelectItem value="styling_tools">Styling Tools</SelectItem>
                        <SelectItem value="sanitizing">Sanitizing</SelectItem>
                        <SelectItem value="towels">Towels</SelectItem>
                        <SelectItem value="equipment">Equipment</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>

                    <Input
                      type="number"
                      min="1"
                      placeholder="Quantity"
                      value={itemForm.watch("quantity") || ""}
                      onChange={(e) => {
                        itemForm.setValue("quantity", parseInt(e.target.value) || 0);
                        calculateItemTotal();
                      }}
                      data-testid="input-item-quantity"
                    />

                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Unit Price"
                      value={itemForm.watch("unitPrice") || ""}
                      onChange={(e) => {
                        itemForm.setValue("unitPrice", e.target.value);
                        calculateItemTotal();
                      }}
                      data-testid="input-item-unit-price"
                    />

                    <Button 
                      type="button"
                      onClick={() => {
                        if (itemForm.watch("itemName") && itemForm.watch("quantity") && itemForm.watch("unitPrice")) {
                          addInvoiceItem(itemForm.getValues());
                          calculateInvoiceTotal();
                        }
                      }}
                      data-testid="button-add-item"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Items List */}
                {invoiceItems.length > 0 && (
                  <div className="space-y-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit Price</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {invoiceItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.itemName}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                            <TableCell>{formatCurrency(item.totalPrice)}</TableCell>
                            <TableCell>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  removeInvoiceItem(index);
                                  calculateInvoiceTotal();
                                }}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="subtotal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subtotal (₹)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          step="0.01"
                          readOnly
                          data-testid="input-subtotal"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="taxAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax Amount (₹)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          onChange={(e) => {
                            field.onChange(e);
                            calculateInvoiceTotal();
                          }}
                          data-testid="input-tax-amount"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="totalAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Amount (₹)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          step="0.01"
                          readOnly
                          data-testid="input-total-amount"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Additional notes about the invoice"
                        data-testid="input-invoice-notes"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onShowFormChange(false);
                    form.reset();
                    setInvoiceItems([]);
                  }}
                  data-testid="button-cancel-invoice"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  data-testid="button-save-invoice"
                >
                  {createInvoiceMutation.isPending ? "Saving..." : "Record Invoice"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <VendorPaymentDialog 
        open={paymentInvoice !== null}
        onOpenChange={(open) => !open && setPaymentInvoice(null)}
        invoice={paymentInvoice}
      />

      {/* View Invoice Dialog */}
      <Dialog 
        open={viewingInvoice !== null} 
        onOpenChange={() => setViewingInvoice(null)}
      >
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
          </DialogHeader>
          
          {viewingInvoice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>Invoice #:</strong> {viewingInvoice.invoiceNumber}
                </div>
                <div>
                  <strong>Vendor:</strong> {viewingInvoice.vendor?.name}
                </div>
                <div>
                  <strong>Date:</strong> {formatDate(viewingInvoice.invoiceDate)}
                </div>
                <div>
                  <strong>Due Date:</strong> {viewingInvoice.dueDate ? formatDate(viewingInvoice.dueDate) : "Not set"}
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Items:</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingInvoice.items?.map((item: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.itemName}</div>
                            {item.description && (
                              <div className="text-sm text-gray-500">{item.description}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell>{formatCurrency(item.totalPrice)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="border-t pt-4">
                <div className="grid grid-cols-2 gap-4 text-right">
                  <div></div>
                  <div className="space-y-1">
                    <div>Subtotal: {formatCurrency(viewingInvoice.subtotal)}</div>
                    <div>Tax: {formatCurrency(viewingInvoice.taxAmount || 0)}</div>
                    <div className="font-bold text-lg">
                      Total: {formatCurrency(viewingInvoice.totalAmount)}
                    </div>
                    <div>
                      Paid: {formatCurrency(viewingInvoice.paidAmount || 0)}
                    </div>
                  </div>
                </div>
              </div>

              {viewingInvoice.notes && (
                <div>
                  <strong>Notes:</strong> {viewingInvoice.notes}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}