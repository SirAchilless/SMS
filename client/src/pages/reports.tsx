import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Calendar,
  Clock,
  User,
  Scissors,
  DollarSign,
  Receipt,
  FileText,
  TrendingUp,
  CreditCard,
  Users,
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText as FilePdf,
  Package,
  TrendingDown
} from "lucide-react";
import { formatDistanceToNow, format, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import InventoryReports from '@/components/reports/inventory-reports';
import VendorReports from '@/components/reports/vendor-reports';
import FinancialReports from '@/components/reports/financial-reports';
import ComprehensiveBilling from '@/components/reports/comprehensive-billing';

export default function Reports() {
  const [activeTab, setActiveTab] = useState("overview");
  const [dateRange, setDateRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'), // Last 30 days
    to: format(new Date(), 'yyyy-MM-dd')
  });
  const [dateRangeOpen, setDateRangeOpen] = useState(false);

  const { data: billedAppointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments/billed", dateRange.from, dateRange.to],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ["/api/transactions", dateRange.from, dateRange.to],
  });

  const { data: paymentMethodStats, isLoading: paymentMethodLoading } = useQuery({
    queryKey: ["/api/reports/payment-methods", dateRange.from, dateRange.to],
  });

  const { data: staffPerformance, isLoading: staffPerformanceLoading } = useQuery({
    queryKey: ["/api/reports/staff-performance", dateRange.from, dateRange.to],
  });

  const { data: dailyBilling, isLoading: dailyBillingLoading } = useQuery({
    queryKey: ["/api/reports/daily-billing", dateRange.from, dateRange.to],
  });

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  // Date range presets
  const setDateRangePreset = (preset: string) => {
    const today = new Date();
    switch (preset) {
      case 'today':
        setDateRange({
          from: format(today, 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd')
        });
        break;
      case 'yesterday':
        const yesterday = subDays(today, 1);
        setDateRange({
          from: format(yesterday, 'yyyy-MM-dd'),
          to: format(yesterday, 'yyyy-MM-dd')
        });
        break;
      case 'last7':
        setDateRange({
          from: format(subDays(today, 7), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd')
        });
        break;
      case 'last30':
        setDateRange({
          from: format(subDays(today, 30), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd')
        });
        break;
      case 'thisMonth':
        setDateRange({
          from: format(startOfMonth(today), 'yyyy-MM-dd'),
          to: format(endOfMonth(today), 'yyyy-MM-dd')
        });
        break;
      case 'thisYear':
        setDateRange({
          from: format(startOfYear(today), 'yyyy-MM-dd'),
          to: format(endOfYear(today), 'yyyy-MM-dd')
        });
        break;
    }
    setDateRangeOpen(false);
  };

  // Export functions
  const convertToCSV = (data: any[]) => {
    if (!data || data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const cell = row[header]?.toString() || '';
          return cell.includes(',') ? `"${cell}"` : cell;
        }).join(',')
      )
    ].join('\n');
    return csvContent;
  };

  const downloadCSV = (data: any[], filename: string) => {
    try {
      const csv = convertToCSV(data);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}.csv`;
      link.click();
    } catch (error) {
      console.error('Error exporting CSV:', error);
    }
  };

  const downloadExcel = (data: any[], filename: string) => {
    try {
      const csv = convertToCSV(data);
      const blob = new Blob([csv], { type: 'application/vnd.ms-excel' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}.xls`;
      link.click();
    } catch (error) {
      console.error('Error exporting Excel:', error);
    }
  };

  const downloadPDF = (data: any[], filename: string, title: string) => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(title, 14, 20);
      
      const headers = Object.keys(data[0] || {});
      const rows = data.map(item => headers.map(header => item[header]?.toString() || ''));
      
      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 30,
      });
      
      doc.save(`${filename}.pdf`);
    } catch (error) {
      console.error('Error exporting PDF:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  // Calculate summary statistics
  const totalBilledRevenue = (billedAppointments as any[] || [])
    .reduce((total: number, apt: any) => total + Number(apt.price || 0), 0);

  const totalTransactions = (transactions as any[] || [])
    .filter((t: any) => t.type === 'income')
    .reduce((total: number, t: any) => total + Number(t.amount || 0), 0);

  // Payment method chart colors
  const PAYMENT_METHOD_COLORS = {
    cash: '#10B981',
    upi: '#3B82F6',
    credit_card: '#F59E0B'
  };

  const getPaymentMethodColor = (method: string) => {
    return PAYMENT_METHOD_COLORS[method as keyof typeof PAYMENT_METHOD_COLORS] || '#6B7280';
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash': return 'Cash';
      case 'upi': return 'UPI';
      case 'credit_card': return 'Credit Card';
      default: return method;
    }
  };

  if (appointmentsLoading || transactionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">
            Comprehensive business reports including payment methods, staff performance, and daily billing
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Date Range Selector */}
          <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {format(new Date(dateRange.from), 'MMM dd')} - {format(new Date(dateRange.to), 'MMM dd, yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Quick Select</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('today')}
                      className="text-xs"
                    >
                      Today
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('yesterday')}
                      className="text-xs"
                    >
                      Yesterday
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('last7')}
                      className="text-xs"
                    >
                      Last 7 days
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('last30')}
                      className="text-xs"
                    >
                      Last 30 days
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('thisMonth')}
                      className="text-xs"
                    >
                      This Month
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRangePreset('thisYear')}
                      className="text-xs"
                    >
                      This Year
                    </Button>
                  </div>
                </div>
                <div className="border-t pt-4 space-y-3">
                  <Label className="text-sm font-medium">Custom Range</Label>
                  <div className="space-y-2">
                    <div>
                      <Label htmlFor="from-date" className="text-xs text-gray-600">From</Label>
                      <Input
                        id="from-date"
                        type="date"
                        value={dateRange.from}
                        onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="to-date" className="text-xs text-gray-600">To</Label>
                      <Input
                        id="to-date"
                        type="date"
                        value={dateRange.to}
                        onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    className="w-full"
                    onClick={() => setDateRangeOpen(false)}
                  >
                    Apply Range
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-apple-green" />
            <span className="text-sm text-gray-600">
              {(billedAppointments as any[] || []).length} billed appointments
            </span>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="inline-flex w-auto min-w-full h-auto p-1 bg-muted rounded-md">
            <TabsTrigger value="overview" className="flex items-center gap-1 px-3 py-2 text-sm whitespace-nowrap">
              <Receipt className="w-4 h-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="comprehensive" className="flex items-center gap-1 px-3 py-2 text-sm whitespace-nowrap">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Comprehensive</span>
            </TabsTrigger>
            <TabsTrigger value="all-transactions" className="flex items-center gap-1 px-2 py-2 text-sm whitespace-nowrap">
              <FileText className="w-4 h-4" />
              <span className="hidden md:inline">All Transactions</span>
              <span className="sm:inline md:hidden">Transactions</span>
            </TabsTrigger>
            <TabsTrigger value="payment-methods" className="flex items-center gap-1 px-2 py-2 text-sm whitespace-nowrap">
              <CreditCard className="w-4 h-4" />
              <span className="hidden md:inline">Payment Methods</span>
              <span className="sm:inline md:hidden">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="staff-performance" className="flex items-center gap-1 px-2 py-2 text-sm whitespace-nowrap">
              <Users className="w-4 h-4" />
              <span className="hidden md:inline">Staff Performance</span>
              <span className="sm:inline md:hidden">Staff</span>
            </TabsTrigger>
            <TabsTrigger value="daily-billing" className="flex items-center gap-1 px-2 py-2 text-sm whitespace-nowrap">
              <Calendar className="w-4 h-4" />
              <span className="hidden md:inline">Daily Billing</span>
              <span className="sm:inline md:hidden">Daily</span>
            </TabsTrigger>
            <TabsTrigger value="inventory" className="flex items-center gap-1 px-3 py-2 text-sm whitespace-nowrap">
              <Package className="w-4 h-4" />
              <span className="hidden sm:inline">Inventory</span>
            </TabsTrigger>
            <TabsTrigger value="vendor" className="flex items-center gap-1 px-3 py-2 text-sm whitespace-nowrap">
              <TrendingDown className="w-4 h-4" />
              <span className="hidden sm:inline">Vendor</span>
            </TabsTrigger>
            <TabsTrigger value="financial" className="flex items-center gap-1 px-3 py-2 text-sm whitespace-nowrap">
              <DollarSign className="w-4 h-4" />
              <span className="hidden sm:inline">Financial</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="comprehensive" className="mt-6">
          <ComprehensiveBilling dateRange={dateRange} />
        </TabsContent>

        <TabsContent value="overview" className="mt-6 space-y-6">
          {/* Summary Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Receipt className="w-4 h-4" />
                  Billed Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-apple-green">
                  {formatCurrency(totalBilledRevenue)}
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  From {(billedAppointments as any[] || []).length} appointments
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Total Income
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-apple-green">
                  {formatCurrency(totalTransactions)}
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  All recorded income
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Average Bill
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {(billedAppointments as any[] || []).length > 0
                    ? formatCurrency(totalBilledRevenue / (billedAppointments as any[]).length)
                    : formatCurrency(0)
                  }
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Per appointment
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Billed Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-apple-blue" />
                Recent Billed Appointments
              </CardTitle>
              <CardDescription>
                Latest completed appointments that have been converted to billing
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(billedAppointments as any[] || []).length === 0 ? (
                <div className="text-center py-8">
                  <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Billed Appointments</h3>
                  <p className="text-gray-600">
                    Completed appointments will appear here once they're converted to billing.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(billedAppointments as any[]).slice(0, 5).map((appointment: any) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      data-testid={`billed-appointment-${appointment.id}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-apple-blue/10 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-apple-blue" />
                          </div>
                        </div>
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">
                            {appointment.customer?.firstName} {appointment.customer?.lastName}
                          </h3>
                          <div className="flex items-center space-x-4 mt-1">
                            <div className="flex items-center text-xs text-gray-600">
                              <Scissors className="w-3 h-3 mr-1" />
                              {appointment.service?.name}
                            </div>
                            <div className="flex items-center text-xs text-gray-600">
                              <Calendar className="w-3 h-3 mr-1" />
                              {formatDate(appointment.appointmentDate)}
                            </div>
                            <div className="flex items-center text-xs text-gray-600">
                              <Clock className="w-3 h-3 mr-1" />
                              {formatTime(appointment.appointmentTime)}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Badge className="bg-green-100 text-green-800">Billed</Badge>
                        <span className="text-lg font-bold text-apple-green">
                          {formatCurrency(appointment.price)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment-methods" className="mt-6 space-y-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">Payment Method Reports</h2>
              <p className="text-gray-600">Analyze revenue by payment method</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-payment-methods">
                  <Download className="w-4 h-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => downloadCSV(
                    (paymentMethodStats as any[] || []).map(stat => ({
                      'Payment Method': getPaymentMethodLabel(stat.method),
                      'Transactions': stat.count,
                      'Total Revenue': Number(stat.total).toFixed(2),
                      'Average Amount': Number(stat.total / stat.count).toFixed(2)
                    })), 
                    'payment-methods-report'
                  )}
                  data-testid="menu-export-csv"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadExcel(
                    (paymentMethodStats as any[] || []).map(stat => ({
                      'Payment Method': getPaymentMethodLabel(stat.method),
                      'Transactions': stat.count,
                      'Total Revenue': Number(stat.total).toFixed(2),
                      'Average Amount': Number(stat.total / stat.count).toFixed(2)
                    })), 
                    'payment-methods-report'
                  )}
                  data-testid="menu-export-excel"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadPDF(
                    (paymentMethodStats as any[] || []).map(stat => ({
                      'Payment Method': getPaymentMethodLabel(stat.method),
                      'Transactions': stat.count,
                      'Total Revenue': Number(stat.total).toFixed(2),
                      'Average Amount': Number(stat.total / stat.count).toFixed(2)
                    })), 
                    'payment-methods-report',
                    'Payment Method Report'
                  )}
                  data-testid="menu-export-pdf"
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Method Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-apple-blue" />
                  Payment Method Distribution
                </CardTitle>
                <CardDescription>Net positive revenue by payment method (excludes expenses)</CardDescription>
              </CardHeader>
              <CardContent>
                {paymentMethodLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue"></div>
                  </div>
                ) : (paymentMethodStats as any[] || []).length === 0 ? (
                  <div className="text-center py-8">
                    <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600">No payment method data available</p>
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(paymentMethodStats as any[] || [])
                            .filter((stat: any) => stat.total > 0)  // Only show positive values in pie chart
                            .map((stat: any) => ({ ...stat, absTotal: Math.abs(stat.total) }))
                          }
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="absTotal"
                          label={({ method, total }) => `${getPaymentMethodLabel(method)}: ${formatCurrency(total)}`}
                        >
                          {(paymentMethodStats as any[] || [])
                            .filter((stat: any) => stat.total > 0)
                            .map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={getPaymentMethodColor(entry.method)} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: any) => [formatCurrency(value), 'Revenue']}
                          labelFormatter={(label: any) => getPaymentMethodLabel(label)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Method Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Payment Method Statistics</CardTitle>
                <CardDescription>Detailed breakdown of payment methods</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {(paymentMethodStats as any[] || []).map((stat: any) => (
                    <div key={stat.method} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: getPaymentMethodColor(stat.method) }}
                        ></div>
                        <div>
                          <h3 className="font-medium">{getPaymentMethodLabel(stat.method)}</h3>
                          <p className="text-sm text-gray-600">{stat.count} transactions</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">{formatCurrency(stat.total)}</div>
                        <div className="text-sm text-gray-600">
                          Avg: {formatCurrency(stat.total / stat.count)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="all-transactions" className="mt-6 space-y-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">All Transactions</h2>
              <p className="text-gray-600">Complete transaction history with export options</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-all-transactions">
                  <Download className="w-4 h-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => downloadCSV(
                    (transactions as any[] || []).map(transaction => ({
                      'Date': formatDate(transaction.transactionDate),
                      'Type': transaction.type.toUpperCase(),
                      'Amount': formatCurrency(transaction.amount),
                      'Description': transaction.description,
                      'Category': transaction.category || 'N/A',
                      'Payment Method': getPaymentMethodLabel(transaction.paymentMethod)
                    })), 
                    'all-transactions-report'
                  )}
                  data-testid="menu-export-transactions-csv"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadExcel(
                    (transactions as any[] || []).map(transaction => ({
                      'Date': formatDate(transaction.transactionDate),
                      'Type': transaction.type.toUpperCase(),
                      'Amount': formatCurrency(transaction.amount),
                      'Description': transaction.description,
                      'Category': transaction.category || 'N/A',
                      'Payment Method': getPaymentMethodLabel(transaction.paymentMethod)
                    })), 
                    'all-transactions-report'
                  )}
                  data-testid="menu-export-transactions-excel"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadPDF(
                    (transactions as any[] || []).map(transaction => ({
                      'Date': formatDate(transaction.transactionDate),
                      'Type': transaction.type.toUpperCase(),
                      'Amount': Number(transaction.amount).toFixed(2),
                      'Description': transaction.description,
                      'Category': transaction.category || 'N/A',
                      'Payment Method': getPaymentMethodLabel(transaction.paymentMethod)
                    })), 
                    'all-transactions-report',
                    'All Transactions Report'
                  )}
                  data-testid="menu-export-transactions-pdf"
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-apple-blue" />
                Transaction History
              </CardTitle>
              <CardDescription>
                Complete transaction history for the selected date range ({formatDate(dateRange.from)} - {formatDate(dateRange.to)})
              </CardDescription>
            </CardHeader>
            <CardContent>
              {transactionsLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading transactions...</p>
                  </div>
                </div>
              ) : (transactions as any[] || []).length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">No transactions found</p>
                  <p className="text-gray-500 text-sm">Try adjusting the date range or add some transactions</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {(transactions as any[]).filter(t => t.type === 'income').length}
                      </div>
                      <div className="text-sm text-gray-600">Income Transactions</div>
                      <div className="text-lg font-semibold text-green-600 mt-1">
                        {formatCurrency((transactions as any[]).filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0))}
                      </div>
                    </div>
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {(transactions as any[]).filter(t => t.type === 'expense').length}
                      </div>
                      <div className="text-sm text-gray-600">Expense Transactions</div>
                      <div className="text-lg font-semibold text-red-600 mt-1">
                        {formatCurrency((transactions as any[]).filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0))}
                      </div>
                    </div>
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {(transactions as any[]).length}
                      </div>
                      <div className="text-sm text-gray-600">Total Transactions</div>
                      <div className="text-lg font-semibold text-blue-600 mt-1">
                        {formatCurrency(
                          (transactions as any[]).filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0) - 
                          (transactions as any[]).filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0)
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Transactions Table */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Method</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(transactions as any[])
                            .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime())
                            .map((transaction: any) => (
                            <tr key={transaction.id} className="hover:bg-gray-50">
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatDate(transaction.transactionDate)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <Badge variant={transaction.type === 'income' ? 'default' : 'secondary'} className={
                                  transaction.type === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }>
                                  {transaction.type === 'income' ? 'Income' : 'Expense'}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-900">
                                <div className="max-w-xs truncate" title={transaction.description}>
                                  {transaction.description}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                {transaction.category || 'N/A'}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                {getPaymentMethodLabel(transaction.paymentMethod)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-right font-medium">
                                <span className={transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                                  {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff-performance" className="mt-6 space-y-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">Staff Performance Reports</h2>
              <p className="text-gray-600">Analyze staff productivity and revenue</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-staff-performance">
                  <Download className="w-4 h-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => downloadCSV(
                    (staffPerformance as any[] || []).map(staff => ({
                      'Staff Name': staff.staffName,
                      'Total Appointments': staff.totalAppointments,
                      'Total Revenue': formatCurrency(staff.totalRevenue),
                      'Average per Appointment': formatCurrency(staff.totalRevenue / staff.totalAppointments),
                      'Top Service': staff.topService || 'N/A'
                    })), 
                    'staff-performance-report'
                  )}
                  data-testid="menu-export-staff-csv"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadExcel(
                    (staffPerformance as any[] || []).map(staff => ({
                      'Staff Name': staff.staffName,
                      'Total Appointments': staff.totalAppointments,
                      'Total Revenue': formatCurrency(staff.totalRevenue),
                      'Average per Appointment': formatCurrency(staff.totalRevenue / staff.totalAppointments),
                      'Top Service': staff.topService || 'N/A'
                    })), 
                    'staff-performance-report'
                  )}
                  data-testid="menu-export-staff-excel"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadPDF(
                    (staffPerformance as any[] || []).map(staff => ({
                      'Staff Name': staff.staffName,
                      'Total Appointments': staff.totalAppointments,
                      'Total Revenue': Number(staff.totalRevenue).toFixed(2),
                      'Average per Appointment': Number(staff.totalRevenue / staff.totalAppointments).toFixed(2),
                      'Top Service': staff.topService || 'N/A'
                    })), 
                    'staff-performance-report',
                    'Staff Performance Report'
                  )}
                  data-testid="menu-export-staff-pdf"
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {staffPerformanceLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading staff performance...</p>
                </div>
              </CardContent>
            </Card>
          ) : (staffPerformance as any[] || []).length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No staff performance data available</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Summary Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-apple-blue" />
                    Team Performance Overview
                  </CardTitle>
                  <CardDescription>Summary statistics for all staff members</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {(staffPerformance as any[]).reduce((sum, staff) => sum + staff.totalAppointments, 0)}
                      </div>
                      <div className="text-sm text-gray-600">Total Appointments</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency((staffPerformance as any[]).reduce((sum, staff) => sum + staff.totalRevenue, 0))}
                      </div>
                      <div className="text-sm text-gray-600">Total Revenue</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {formatCurrency((staffPerformance as any[]).reduce((sum, staff) => sum + staff.totalRevenue, 0) / (staffPerformance as any[]).reduce((sum, staff) => sum + staff.totalAppointments, 0))}
                      </div>
                      <div className="text-sm text-gray-600">Avg per Appointment</div>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">
                        {(staffPerformance as any[]).length}
                      </div>
                      <div className="text-sm text-gray-600">Active Staff</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Individual Staff Performance - Optimized Grid Layout */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-apple-blue" />
                    Individual Staff Performance
                  </CardTitle>
                  <CardDescription>Detailed breakdown by staff member - optimized view</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {(staffPerformance as any[])
                      .sort((a, b) => b.totalRevenue - a.totalRevenue) // Sort by revenue desc
                      .map((staff: any, index: number) => (
                      <div key={staff.staffId} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        {/* Staff Header */}
                        <div className="flex items-center gap-3 mb-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                            index === 0 ? 'bg-yellow-500' : 
                            index === 1 ? 'bg-gray-400' : 
                            index === 2 ? 'bg-orange-500' : 'bg-blue-500'
                          }`}>
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold truncate">{staff.staffName}</h3>
                            <p className="text-sm text-gray-600 truncate">
                              {staff.topService ? `Specializes in ${staff.topService}` : 'Multi-service provider'}
                            </p>
                          </div>
                        </div>

                        {/* Key Metrics - Compact Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="text-center p-3 bg-green-50 rounded-lg">
                            <div className="text-lg font-bold text-apple-green">
                              {formatCurrency(staff.totalRevenue)}
                            </div>
                            <div className="text-xs text-gray-600">Total Revenue</div>
                          </div>
                          <div className="text-center p-3 bg-blue-50 rounded-lg">
                            <div className="text-lg font-bold text-blue-600">{staff.totalAppointments}</div>
                            <div className="text-xs text-gray-600">Appointments</div>
                          </div>
                          <div className="text-center p-3 bg-purple-50 rounded-lg">
                            <div className="text-lg font-bold text-purple-600">
                              {formatCurrency(staff.totalRevenue / staff.totalAppointments)}
                            </div>
                            <div className="text-xs text-gray-600">Avg/Appointment</div>
                          </div>
                          <div className="text-center p-3 bg-orange-50 rounded-lg">
                            <div className="text-lg font-bold text-orange-600">
                              {Object.keys(staff.services).length}
                            </div>
                            <div className="text-xs text-gray-600">Services</div>
                          </div>
                        </div>

                        {/* Top Services - Compact List */}
                        <div>
                          <h4 className="font-medium text-sm mb-2 text-gray-700">Top Services</h4>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {Object.entries(staff.services)
                              .sort(([,a], [,b]) => (b as number) - (a as number)) // Sort by count desc
                              .slice(0, 5) // Show only top 5 services
                              .map(([service, count]: [string, any]) => (
                              <div key={service} className="flex justify-between items-center p-2 bg-gray-50 rounded text-sm">
                                <span className="font-medium truncate text-xs">{service}</span>
                                <Badge variant="outline" className="ml-2 text-xs h-5">{count}x</Badge>
                              </div>
                            ))}
                            {Object.keys(staff.services).length > 5 && (
                              <div className="text-xs text-gray-500 text-center py-1">
                                +{Object.keys(staff.services).length - 5} more services
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="daily-billing" className="mt-6 space-y-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">Daily Billing Reports</h2>
              <p className="text-gray-600">Track daily revenue and payment trends</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-daily-billing">
                  <Download className="w-4 h-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => downloadCSV(
                    (dailyBilling as any[] || []).map(day => ({
                      'Date': formatDate(day.date),
                      'Total Revenue': formatCurrency(day.totalRevenue),
                      'Transactions': day.transactionCount,
                      'Cash': formatCurrency(day.paymentMethods.cash || 0),
                      'UPI': formatCurrency(day.paymentMethods.upi || 0),
                      'Credit Card': formatCurrency(day.paymentMethods.credit_card || 0)
                    })), 
                    'daily-billing-report'
                  )}
                  data-testid="menu-export-daily-csv"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadExcel(
                    (dailyBilling as any[] || []).map(day => ({
                      'Date': formatDate(day.date),
                      'Total Revenue': formatCurrency(day.totalRevenue),
                      'Transactions': day.transactionCount,
                      'Cash': formatCurrency(day.paymentMethods.cash || 0),
                      'UPI': formatCurrency(day.paymentMethods.upi || 0),
                      'Credit Card': formatCurrency(day.paymentMethods.credit_card || 0)
                    })), 
                    'daily-billing-report'
                  )}
                  data-testid="menu-export-daily-excel"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Download Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => downloadPDF(
                    (dailyBilling as any[] || []).map(day => ({
                      'Date': formatDate(day.date),
                      'Total Revenue': Number(day.totalRevenue).toFixed(2),
                      'Transactions': day.transactionCount,
                      'Cash': Number(day.paymentMethods.cash || 0).toFixed(2),
                      'UPI': Number(day.paymentMethods.upi || 0).toFixed(2),
                      'Credit Card': Number(day.paymentMethods.credit_card || 0).toFixed(2)
                    })), 
                    'daily-billing-report',
                    'Daily Billing Report'
                  )}
                  data-testid="menu-export-daily-pdf"
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-apple-blue" />
                Daily Billing Report
              </CardTitle>
              <CardDescription>Revenue breakdown by date with payment method details</CardDescription>
            </CardHeader>
            <CardContent>
              {dailyBillingLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading daily billing...</p>
                  </div>
                </div>
              ) : (dailyBilling as any[] || []).length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No daily billing data available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(dailyBilling as any[]).map((day: any) => (
                    <div key={day.date} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <div>
                          <h3 className="font-medium text-lg">{formatDate(day.date)}</h3>
                          <p className="text-sm text-gray-600">{day.transactionCount} transactions</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-apple-green">{formatCurrency(day.totalRevenue)}</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        {Object.entries(day.paymentMethods).map(([method, amount]: [string, any]) => (
                          <div key={method} className="text-center p-3 bg-gray-50 rounded">
                            <div className="font-medium text-sm">{getPaymentMethodLabel(method)}</div>
                            <div className="text-lg font-bold" style={{ color: getPaymentMethodColor(method) }}>
                              {formatCurrency(amount)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="mt-6">
          <InventoryReports 
            onExportCSV={downloadCSV}
            onExportPDF={downloadPDF}
          />
        </TabsContent>

        <TabsContent value="vendor" className="mt-6">
          <VendorReports 
            onExportCSV={downloadCSV}
            onExportPDF={downloadPDF}
          />
        </TabsContent>

        <TabsContent value="financial" className="mt-6">
          <FinancialReports 
            onExportCSV={downloadCSV}
            onExportPDF={downloadPDF}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}