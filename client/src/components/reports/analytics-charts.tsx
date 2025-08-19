import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Users, Scissors, DollarSign } from "lucide-react";

const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#5856D6'];

export default function AnalyticsCharts() {
  const [revenueRange, setRevenueRange] = useState("30");

  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - parseInt(revenueRange) * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ["/api/dashboard/revenue", startDate, endDate],
  });

  const { data: popularServices, isLoading: servicesLoading } = useQuery({
    queryKey: ["/api/dashboard/popular-services"],
  });

  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ["/api/customers"],
  });

  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments"],
  });

  // Prepare revenue chart data
  const revenueChartData = (revenueData as any[] | undefined)?.map((item: any) => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    revenue: item.revenue,
  })) || [];

  // Prepare service performance data for pie chart
  const serviceChartData = (popularServices as any[] | undefined)?.map((service: any, index: number) => ({
    name: service.serviceName,
    value: service.revenue,
    bookings: service.bookings,
    color: COLORS[index % COLORS.length],
  })) || [];

  // Calculate customer metrics
  const totalCustomers = (customers as any[] | undefined)?.length || 0;
  const newCustomersThisMonth = (customers as any[] | undefined)?.filter((customer: any) => {
    const createdDate = new Date(customer.createdAt);
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    return createdDate.getMonth() === currentMonth && createdDate.getFullYear() === currentYear;
  }).length || 0;

  // Calculate appointment metrics
  const totalAppointments = (appointments as any[] | undefined)?.length || 0;
  const completedAppointments = (appointments as any[] | undefined)?.filter((apt: any) => apt.status === 'completed').length || 0;
  const completionRate = totalAppointments > 0 ? (completedAppointments / totalAppointments) * 100 : 0;

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(value);

  if (revenueLoading || servicesLoading || customersLoading || appointmentsLoading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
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
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white rounded-xl shadow-sm">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-apple-blue bg-opacity-10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-8 h-8 text-apple-blue" />
            </div>
            <p className="text-2xl font-bold text-apple-blue mb-2">
              {revenueData ? formatCurrency((revenueData as any[]).reduce((sum: number, item: any) => sum + item.revenue, 0)) : '$0'}
            </p>
            <p className="text-sm text-gray-500">Total Revenue (Last {revenueRange} days)</p>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl shadow-sm">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-apple-green bg-opacity-10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-apple-green" />
            </div>
            <p className="text-2xl font-bold text-apple-green mb-2">{totalCustomers}</p>
            <p className="text-sm text-gray-500">Total Customers</p>
            <p className="text-xs text-apple-green mt-1">+{newCustomersThisMonth} this month</p>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl shadow-sm">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-apple-orange bg-opacity-10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-apple-orange" />
            </div>
            <p className="text-2xl font-bold text-apple-orange mb-2">{completionRate.toFixed(1)}%</p>
            <p className="text-sm text-gray-500">Appointment Completion Rate</p>
            <p className="text-xs text-gray-400 mt-1">{completedAppointments} of {totalAppointments} completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend Chart */}
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Revenue Trend</CardTitle>
            <Select value={revenueRange} onValueChange={setRevenueRange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="date" 
                  stroke="#666"
                  fontSize={12}
                />
                <YAxis 
                  stroke="#666"
                  fontSize={12}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  formatter={(value) => [formatCurrency(Number(value)), "Revenue"]}
                  labelStyle={{ color: '#666' }}
                />
                <Bar 
                  dataKey="revenue" 
                  fill="hsl(207 90% 54%)" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Service Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>Service Revenue Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={serviceChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                  >
                    {serviceChartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [formatCurrency(Number(value)), "Revenue"]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {serviceChartData.map((service: any, index: number) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center">
                    <div 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: service.color }}
                    ></div>
                    <span>{service.name}</span>
                  </div>
                  <span className="font-medium">{formatCurrency(service.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>Service Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(popularServices as any[] | undefined)?.map((service: any, index: number) => (
                <div key={service.serviceId} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-apple-blue bg-opacity-10 rounded-lg flex items-center justify-center mr-3">
                      <Scissors className="w-4 h-4 text-apple-blue" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{service.serviceName}</p>
                      <p className="text-xs text-gray-500">{service.bookings} bookings</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-apple-green text-sm">
                      {formatCurrency(service.revenue)}
                    </p>
                  </div>
                </div>
              ))}
              
              {(!(popularServices as any[]) || (popularServices as any[]).length === 0) && (
                <div className="text-center py-8 text-gray-500">
                  <p>No service data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
