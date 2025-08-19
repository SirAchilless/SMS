import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign,
  Receipt,
  Users,
  Calendar,
  CreditCard,
  Scissors,
  TrendingUp,
  TrendingDown,
  FileText,
  Download,
  User,
  Clock,
  FileSpreadsheet
} from "lucide-react";
import { format } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line } from "recharts";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ComprehensiveBillingProps {
  dateRange: {
    from: string;
    to: string;
  };
}

export default function ComprehensiveBilling({ dateRange }: ComprehensiveBillingProps) {
  const [activeTab, setActiveTab] = useState("summary");

  const { data: billingData, isLoading } = useQuery({
    queryKey: ["/api/reports/comprehensive-billing", dateRange.from, dateRange.to],
  });

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'MMM dd, yyyy');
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

  // Chart colors
  const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];

  const exportToPDF = (title: string, data: any[]) => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(`Comprehensive Billing Report - ${title}`, 14, 20);
      doc.setFontSize(12);
      doc.text(`Period: ${formatDate(dateRange.from)} to ${formatDate(dateRange.to)}`, 14, 30);
      
      if (!data || data.length === 0) {
        doc.text('No data available for the selected period.', 14, 50);
      } else {
        const headers = Object.keys(data[0]);
        const rows = data.map(item => headers.map(header => {
          const value = item[header];
          if (Array.isArray(value)) return value.join(', ');
          if (typeof value === 'object' && value !== null) return JSON.stringify(value);
          return value?.toString() || '';
        }));
        
        autoTable(doc, {
          head: [headers],
          body: rows,
          startY: 40,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [16, 185, 129] }
        });
      }
      
      doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}_report.pdf`);
    } catch (error) {
      console.error('Error exporting PDF:', error);
    }
  };

  const exportToCSV = (title: string, data: any[]) => {
    try {
      if (!data || data.length === 0) {
        alert('No data available to export.');
        return;
      }

      // Convert JSON to CSV manually
      const headers = Object.keys(data[0]);
      const csvContent = [
        headers.join(','), // Header row
        ...data.map(row => 
          headers.map(header => {
            const value = row[header];
            // Handle values that might contain commas or quotes
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value || '';
          }).join(',')
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${title.toLowerCase().replace(/\s+/g, '_')}_report.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Error exporting CSV file.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Loading comprehensive billing report...</p>
        </div>
      </div>
    );
  }

  if (!billingData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No billing data available for the selected period.</p>
      </div>
    );
  }

  const { 
    summary = {} as any, 
    paymentBreakdown = [] as any[], 
    customerBilling = [] as any[], 
    staffPerformance = [] as any[], 
    serviceAnalysis = [] as any[], 
    dailyBreakdown = [] as any[], 
    detailedTransactions = [] as any[], 
    detailedAppointments = [] as any[] 
  } = billingData || {};

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary.totalRevenue)}
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {summary.totalBilledAppointments} appointments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-red-600" />
              Total Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(summary.totalExpenses)}
            </div>
            <p className="text-xs text-gray-600 mt-1">
              All recorded expenses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              Net Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${summary.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(summary.netProfit)}
            </div>
            <p className="text-xs text-gray-600 mt-1">
              Revenue - Expenses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-purple-600" />
              Average Bill
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {formatCurrency(summary.averageBillValue)}
            </div>
            <p className="text-xs text-gray-600 mt-1">
              Per appointment
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="summary" className="flex items-center gap-1 text-xs">
            <Receipt className="w-3 h-3" />
            Summary
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-1 text-xs">
            <CreditCard className="w-3 h-3" />
            Payments
          </TabsTrigger>
          <TabsTrigger value="customers" className="flex items-center gap-1 text-xs">
            <Users className="w-3 h-3" />
            Customers
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center gap-1 text-xs">
            <User className="w-3 h-3" />
            Staff
          </TabsTrigger>
          <TabsTrigger value="services" className="flex items-center gap-1 text-xs">
            <Scissors className="w-3 h-3" />
            Services
          </TabsTrigger>
          <TabsTrigger value="daily" className="flex items-center gap-1 text-xs">
            <Calendar className="w-3 h-3" />
            Daily
          </TabsTrigger>
          <TabsTrigger value="transactions" className="flex items-center gap-1 text-xs">
            <FileText className="w-3 h-3" />
            Details
          </TabsTrigger>
        </TabsList>

        {/* Summary Tab */}
        <TabsContent value="summary" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Payment Methods Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Payment Methods Breakdown
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToPDF('Payment Methods', paymentBreakdown)}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      PDF
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToCSV('Payment Methods', paymentBreakdown)}
                      className="flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      CSV
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentBreakdown}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="total"
                        nameKey="method"
                      >
                        {paymentBreakdown.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => [formatCurrency(value), "Amount"]}
                        labelFormatter={(label) => label.toUpperCase()}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  {paymentBreakdown.map((method: any, index: number) => (
                    <div key={method.method} className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-sm">
                        {method.method.toUpperCase()}: {formatCurrency(method.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Daily Revenue Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Daily Revenue Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyBreakdown.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => format(new Date(value), 'MMM dd')}
                      />
                      <YAxis tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                      <Tooltip 
                        formatter={(value: any) => [formatCurrency(value), "Revenue"]}
                        labelFormatter={(label) => formatDate(label)}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="totalRevenue" 
                        stroke="#10B981" 
                        strokeWidth={2}
                        dot={{ fill: '#10B981' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Payment Methods Tab */}
        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Payment Methods Analysis
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToPDF('Payment Methods', paymentBreakdown)}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToCSV('Payment Methods', paymentBreakdown)}
                    className="flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    CSV
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>Breakdown of payments by method</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {paymentBreakdown.map((method: any) => (
                  <div key={method.method} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="font-medium">{method.method.toUpperCase()}</p>
                        <p className="text-sm text-gray-600">{method.count} transactions</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{formatCurrency(method.total)}</p>
                      <p className="text-sm text-gray-600">
                        {((method.total / summary.totalRevenue) * 100).toFixed(1)}% of total
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Customers Tab */}
        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Customer Billing Analysis
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToPDF('Customer Billing', customerBilling)}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToCSV('Customer Billing', customerBilling.map(customer => ({
                      CustomerName: customer.customerName,
                      TotalBilled: customer.totalBilled,
                      AppointmentCount: customer.appointmentCount,
                      AverageSpend: customer.averageSpend,
                      Services: customer.services.join(', ')
                    })))}
                    className="flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    CSV
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>Top customers by billing amount</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {customerBilling.slice(0, 10).map((customer: any) => (
                  <div key={customer.customerId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{customer.customerName}</h4>
                      <p className="text-sm text-gray-600">{customer.appointmentCount} appointments</p>
                    </div>
                    <div className="flex-1 text-center">
                      <p className="font-bold text-lg">{formatCurrency(customer.totalBilled)}</p>
                      <p className="text-sm text-gray-600">Avg: {formatCurrency(customer.averageSpend)}</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-1 justify-end">
                        {customer.services.slice(0, 3).map((service: string, index: number) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {service}
                          </Badge>
                        ))}
                        {customer.services.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{customer.services.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Staff Performance Analysis
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToPDF('Staff Performance', staffPerformance)}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToCSV('Staff Performance', staffPerformance.map(staff => ({
                      StaffName: staff.staffName,
                      TotalRevenue: staff.totalRevenue,
                      AppointmentCount: staff.appointmentCount,
                      AveragePerAppointment: staff.averagePerAppointment,
                      TopServices: Object.entries(staff.services).map(([service, count]) => `${service}(${count})`).join(', ')
                    })))}
                    className="flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    CSV
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>Revenue generated by each staff member</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {staffPerformance.map((staff: any) => (
                  <div key={staff.staffId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{staff.staffName}</h4>
                      <p className="text-sm text-gray-600">{staff.appointmentCount} appointments</p>
                    </div>
                    <div className="flex-1 text-center">
                      <p className="font-bold text-lg">{formatCurrency(staff.totalRevenue)}</p>
                      <p className="text-sm text-gray-600">Avg: {formatCurrency(staff.averagePerAppointment)}</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-1 justify-end">
                        {Object.entries(staff.services)
                          .sort(([,a], [,b]) => (b as number) - (a as number))
                          .slice(0, 2)
                          .map(([service, count], index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {service} ({count})
                            </Badge>
                          ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Service Performance Analysis
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToPDF('Service Analysis', serviceAnalysis)}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToCSV('Service Analysis', serviceAnalysis.map(service => ({
                      ServiceName: service.serviceName,
                      BookingCount: service.bookingCount,
                      TotalRevenue: service.totalRevenue,
                      AveragePrice: service.averagePrice,
                      PercentOfTotal: `${((service.totalRevenue / summary.totalRevenue) * 100).toFixed(1)}%`
                    })))}
                    className="flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    CSV
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>Revenue breakdown by services</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {serviceAnalysis.map((service: any) => (
                  <div key={service.serviceId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{service.serviceName}</h4>
                      <p className="text-sm text-gray-600">{service.bookingCount} bookings</p>
                    </div>
                    <div className="flex-1 text-center">
                      <p className="font-bold text-lg">{formatCurrency(service.totalRevenue)}</p>
                      <p className="text-sm text-gray-600">Avg: {formatCurrency(service.averagePrice)}</p>
                    </div>
                    <div className="flex-1 text-right">
                      <Badge variant="outline">
                        {((service.totalRevenue / summary.totalRevenue) * 100).toFixed(1)}% of total
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Daily Tab */}
        <TabsContent value="daily" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Daily Billing Breakdown
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToPDF('Daily Breakdown', dailyBreakdown)}
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => exportToCSV('Daily Breakdown', dailyBreakdown.map(day => ({
                      Date: day.date,
                      TotalRevenue: day.totalRevenue,
                      TransactionCount: day.transactionCount,
                      AppointmentCount: day.appointmentCount,
                      PaymentMethods: Object.entries(day.paymentMethods).map(([method, amount]) => `${method}:${amount}`).join(', ')
                    })))}
                    className="flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    CSV
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>Day-by-day revenue analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dailyBreakdown.slice(0, 15).map((day: any) => (
                  <div key={day.date} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{formatDate(day.date)}</h4>
                      <p className="text-sm text-gray-600">{day.transactionCount} transactions, {day.appointmentCount} appointments</p>
                    </div>
                    <div className="flex-1 text-center">
                      <p className="font-bold text-lg">{formatCurrency(day.totalRevenue)}</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-1 justify-end">
                        {Object.entries(day.paymentMethods).map(([method, amount]) => (
                          <Badge key={method} variant="outline" className="text-xs">
                            {method}: {formatCurrency(amount as number)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transaction Details Tab */}
        <TabsContent value="transactions" className="space-y-4">
          <div className="grid gap-6">
            {/* Detailed Appointments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Billed Appointments Details
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToPDF('Billed Appointments', detailedAppointments.map((apt: any) => ({
                        BillingNumber: apt.billingNumber || 'N/A',
                        Date: apt.appointmentDate,
                        Time: apt.appointmentTime,
                        Customer: `${apt.customer.firstName} ${apt.customer.lastName}`,
                        Staff: `${apt.staff.firstName} ${apt.staff.lastName}`,
                        Service: apt.service.name,
                        Amount: apt.price,
                        Status: apt.status
                      })))}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      PDF
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToCSV('Billed Appointments', detailedAppointments.map((apt: any) => ({
                        BillingNumber: apt.billingNumber || 'N/A',
                        Date: apt.appointmentDate,
                        Time: apt.appointmentTime,
                        Customer: `${apt.customer.firstName} ${apt.customer.lastName}`,
                        Staff: `${apt.staff.firstName} ${apt.staff.lastName}`,
                        Service: apt.service.name,
                        Amount: apt.price,
                        Status: apt.status
                      })))}
                      className="flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      CSV
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {detailedAppointments.slice(0, 20).map((appointment: any) => (
                    <div key={appointment.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{formatDate(appointment.appointmentDate)}</p>
                          <Badge variant="outline" className="text-xs">
                            <Clock className="w-3 h-3 mr-1" />
                            {formatTime(appointment.appointmentTime)}
                          </Badge>
                        </div>
                        {appointment.billingNumber && (
                          <div className="mb-1">
                            <Badge variant="secondary" className="text-xs">
                              #{appointment.billingNumber}
                            </Badge>
                          </div>
                        )}
                        <p className="text-sm text-gray-600">
                          {appointment.customer.firstName} {appointment.customer.lastName} • {appointment.staff.firstName} {appointment.staff.lastName}
                        </p>
                      </div>
                      <div className="flex-1 text-center">
                        <p className="font-medium">{appointment.service.name}</p>
                        <p className="font-bold text-lg">{formatCurrency(appointment.price)}</p>
                      </div>
                      <div className="flex-1 text-right">
                        <Badge variant={appointment.status === 'completed' ? 'default' : 'secondary'}>
                          {appointment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* All Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  All Transactions
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToPDF('All Transactions', detailedTransactions.map((txn: any) => ({
                        Date: txn.transactionDate,
                        Type: txn.type,
                        Amount: txn.amount,
                        Description: txn.description,
                        PaymentMethod: txn.paymentMethod,
                        Category: txn.category || 'N/A'
                      })))}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      PDF
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => exportToCSV('All Transactions', detailedTransactions.map((txn: any) => ({
                        Date: txn.transactionDate,
                        Type: txn.type,
                        Amount: txn.amount,
                        Description: txn.description,
                        PaymentMethod: txn.paymentMethod,
                        Category: txn.category || 'N/A'
                      })))}
                      className="flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      CSV
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {detailedTransactions.slice(0, 20).map((transaction: any) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{formatDate(transaction.transactionDate)}</p>
                          <Badge variant={transaction.type === 'income' ? 'default' : 'destructive'}>
                            {transaction.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 truncate">{transaction.description}</p>
                      </div>
                      <div className="flex-1 text-center">
                        <p className={`font-bold text-lg ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </p>
                      </div>
                      <div className="flex-1 text-right">
                        <Badge variant="outline">
                          {transaction.paymentMethod?.toUpperCase() || 'CASH'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}