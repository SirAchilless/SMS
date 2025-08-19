import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  Users,
  Receipt,
  DollarSign,
  Clock,
  Download,
  FileSpreadsheet,
  FileText as FilePdf,
  TrendingUp
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

interface VendorReportsProps {
  onExportCSV: (data: any[], filename: string) => void;
  onExportPDF: (data: any[], filename: string, title: string) => void;
}

export default function VendorReports({ onExportCSV, onExportPDF }: VendorReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState("30");

  const { data: vendors, isLoading: vendorsLoading } = useQuery({
    queryKey: ['/api/vendors'],
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/vendor-invoices'],
  });

  const { data: unpaidInvoices, isLoading: unpaidLoading } = useQuery({
    queryKey: ['/api/vendor-invoices/unpaid'],
  });

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  // Calculate vendor metrics
  const totalVendors = (vendors as any[] || []).length;
  const totalInvoices = (invoices as any[] || []).length;
  const totalSpending = (invoices as any[] || []).reduce((sum: number, invoice: any) => 
    sum + parseFloat(invoice.totalAmount || 0), 0);
  const totalUnpaid = (unpaidInvoices as any[] || []).reduce((sum: number, invoice: any) => 
    sum + (parseFloat(invoice.totalAmount || 0) - parseFloat(invoice.paidAmount || 0)), 0);

  // Prepare spending by vendor
  const vendorSpendingData = (invoices as any[] || [])
    .reduce((acc: any, invoice: any) => {
      const vendorName = invoice.vendor?.name || 'Unknown Vendor';
      if (!acc[vendorName]) {
        acc[vendorName] = { vendor: vendorName, total: 0, invoices: 0, paid: 0, unpaid: 0 };
      }
      acc[vendorName].total += parseFloat(invoice.totalAmount || 0);
      acc[vendorName].invoices += 1;
      acc[vendorName].paid += parseFloat(invoice.paidAmount || 0);
      acc[vendorName].unpaid += parseFloat(invoice.totalAmount || 0) - parseFloat(invoice.paidAmount || 0);
      return acc;
    }, {});

  const vendorChartData = Object.values(vendorSpendingData)
    .sort((a: any, b: any) => b.total - a.total)
    .slice(0, 10);

  // Prepare payment status breakdown
  const paymentStatusData = (invoices as any[] || [])
    .reduce((acc: any, invoice: any) => {
      const status = invoice.status || 'pending';
      if (!acc[status]) {
        acc[status] = { status, count: 0, amount: 0 };
      }
      acc[status].count += 1;
      acc[status].amount += parseFloat(invoice.totalAmount || 0);
      return acc;
    }, {});

  const statusChartData = Object.values(paymentStatusData);

  // Prepare monthly spending trend
  const monthlySpendingData = (invoices as any[] || [])
    .filter((invoice: any) => {
      const invoiceDate = new Date(invoice.invoiceDate);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(selectedPeriod));
      return invoiceDate >= cutoffDate;
    })
    .reduce((acc: any, invoice: any) => {
      const month = new Date(invoice.invoiceDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!acc[month]) {
        acc[month] = { month, amount: 0, invoices: 0 };
      }
      acc[month].amount += parseFloat(invoice.totalAmount || 0);
      acc[month].invoices += 1;
      return acc;
    }, {});

  const spendingTrendData = Object.values(monthlySpendingData).slice(-12);

  const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#5856D6', '#00C7BE'];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return '#34C759';
      case 'pending': return '#FF9500';
      case 'overdue': return '#FF3B30';
      default: return '#6B7280';
    }
  };

  if (vendorsLoading || invoicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Loading vendor reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Vendor Reports</h2>
          <p className="text-gray-600">Vendor performance, spending analysis, and payment tracking</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-vendor">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem 
              onClick={() => onExportCSV(
                Object.values(vendorSpendingData).map((vendor: any) => ({
                  'Vendor Name': vendor.vendor,
                  'Total Invoices': vendor.invoices,
                  'Total Spending': formatCurrency(vendor.total),
                  'Amount Paid': formatCurrency(vendor.paid),
                  'Amount Unpaid': formatCurrency(vendor.unpaid),
                  'Payment Rate': `${((vendor.paid / vendor.total) * 100).toFixed(1)}%`
                })), 
                'vendor-spending-report'
              )}
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Download CSV
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onExportPDF(
                Object.values(vendorSpendingData).map((vendor: any) => ({
                  'Vendor': vendor.vendor,
                  'Invoices': vendor.invoices,
                  'Total Spending': Number(vendor.total).toFixed(2),
                  'Amount Paid': Number(vendor.paid).toFixed(2),
                  'Amount Unpaid': Number(vendor.unpaid).toFixed(2)
                })), 
                'vendor-spending-report',
                'Vendor Spending Report'
              )}
            >
              <FilePdf className="w-4 h-4 mr-2" />
              Download PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Vendors</p>
                <p className="text-2xl font-bold text-gray-900">{totalVendors}</p>
              </div>
              <Users className="w-8 h-8 text-apple-blue" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Spending</p>
                <p className="text-2xl font-bold text-apple-orange">{formatCurrency(totalSpending)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-apple-orange" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Invoices</p>
                <p className="text-2xl font-bold text-apple-green">{totalInvoices}</p>
              </div>
              <Receipt className="w-8 h-8 text-apple-green" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Unpaid Amount</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(totalUnpaid)}</p>
              </div>
              <Clock className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by Vendor */}
        <Card>
          <CardHeader>
            <CardTitle>Top Vendors by Spending</CardTitle>
            <CardDescription>Highest spending vendors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vendorChartData} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="vendor" type="category" width={100} />
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Total Spending']} />
                  <Bar dataKey="total" fill="#007AFF" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Payment Status */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Status Distribution</CardTitle>
            <CardDescription>Invoice payment status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="amount"
                    label={({ status, amount }) => `${status}: ${formatCurrency(amount)}`}
                  >
                    {statusChartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={getStatusColor(entry.status)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Spending Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Monthly Spending Trend</span>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                </SelectContent>
              </Select>
            </CardTitle>
            <CardDescription>Vendor spending over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={spendingTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Spending']} />
                  <Line type="monotone" dataKey="amount" stroke="#FF9500" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Unpaid Invoices */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-red-600" />
              Unpaid Invoices
            </CardTitle>
            <CardDescription>Invoices requiring payment</CardDescription>
          </CardHeader>
          <CardContent>
            {unpaidLoading ? (
              <div className="text-center py-4">Loading...</div>
            ) : (unpaidInvoices as any[] || []).length === 0 ? (
              <div className="text-center py-8">
                <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">All invoices are paid</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(unpaidInvoices as any[]).slice(0, 5).map((invoice: any) => (
                  <div key={invoice.id} className="flex items-center justify-between p-3 border border-orange-200 rounded-lg bg-orange-50">
                    <div>
                      <div className="font-medium text-gray-900">{invoice.vendor?.name}</div>
                      <div className="text-sm text-gray-600">#{invoice.invoiceNumber}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-red-600">
                        {formatCurrency(parseFloat(invoice.totalAmount) - parseFloat(invoice.paidAmount || 0))}
                      </div>
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        {invoice.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}