import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface RevenueData {
  date: string;
  revenue: number;
}

interface TransactionData {
  id: string;
  type: 'income' | 'expense';
  amount: string;
  transactionDate: string;
  description: string;
  category?: string;
  paymentMethod: string;
}

export default function RevenueChart() {
  const [period, setPeriod] = useState("7");

  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];

  const { data: revenueData, isLoading: revenueLoading } = useQuery<RevenueData[]>({
    queryKey: ["/api/dashboard/revenue", startDate, endDate],
    queryFn: async () => {
      const response = await fetch(`/api/dashboard/revenue?startDate=${startDate}&endDate=${endDate}`);
      if (!response.ok) {
        throw new Error('Failed to fetch revenue data');
      }
      return response.json();
    },
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<TransactionData[]>({
    queryKey: ["/api/transactions", startDate, endDate],
  });

  const isLoading = revenueLoading || transactionsLoading;

  if (isLoading) {
    return (
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Revenue & Expense Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gray-100 rounded-xl animate-pulse"></div>
        </CardContent>
      </Card>
    );
  }

  // Process expense data from transactions
  const expenseData = new Map<string, number>();
  
  if (transactions) {
    transactions
      .filter(t => t.type === 'expense' && t.transactionDate >= startDate && t.transactionDate <= endDate)
      .forEach(t => {
        const current = expenseData.get(t.transactionDate) || 0;
        expenseData.set(t.transactionDate, current + Number(t.amount));
      });
  }

  // Combine revenue and expense data
  const chartData = revenueData?.map((item) => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    revenue: item.revenue,
    expenses: expenseData.get(item.date) || 0,
    profit: item.revenue - (expenseData.get(item.date) || 0),
  })) || [];

  // If no data, show a helpful message
  if (!isLoading && (!revenueData || revenueData.length === 0)) {
    return (
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Revenue & Expense Trend</CardTitle>
            <Select value={period} onValueChange={setPeriod}>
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
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <div className="text-center text-gray-500">
              <div className="text-lg font-medium mb-2">No financial data available</div>
              <div className="text-sm">Create some billing records to see the trend</div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white rounded-xl shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Revenue & Expense Trend</CardTitle>
          <Select value={period} onValueChange={setPeriod}>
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
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="date" 
                stroke="#666"
                fontSize={12}
              />
              <YAxis 
                stroke="#666"
                fontSize={12}
                tickFormatter={(value) => `₹${value.toLocaleString()}`}
              />
              <Tooltip 
                formatter={(value: any, name: string) => [
                  `₹${Number(value).toLocaleString()}`, 
                  name === 'revenue' ? 'Revenue' : name === 'expenses' ? 'Expenses' : 'Profit'
                ]}
                labelStyle={{ color: '#666' }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#34C759" 
                strokeWidth={3}
                dot={{ fill: "#34C759", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: "#34C759", strokeWidth: 2 }}
                name="Revenue"
              />
              <Line 
                type="monotone" 
                dataKey="expenses" 
                stroke="#FF3B30" 
                strokeWidth={3}
                dot={{ fill: "#FF3B30", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: "#FF3B30", strokeWidth: 2 }}
                name="Expenses"
              />
              <Line 
                type="monotone" 
                dataKey="profit" 
                stroke="#007AFF" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: "#007AFF", strokeWidth: 2, r: 3 }}
                activeDot={{ r: 5, stroke: "#007AFF", strokeWidth: 2 }}
                name="Profit"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
