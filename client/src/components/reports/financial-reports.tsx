import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  DollarSign,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText as FilePdf,
  CreditCard
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart } from "recharts";

interface FinancialReportsProps {
  onExportCSV: (data: any[], filename: string) => void;
  onExportPDF: (data: any[], filename: string, title: string) => void;
}

export default function FinancialReports({ onExportCSV, onExportPDF }: FinancialReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState("30");

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['/api/transactions'],
  });

  const { data: paymentMethods, isLoading: paymentMethodsLoading } = useQuery({
    queryKey: ['/api/reports/payment-methods'],
  });

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  // Calculate financial metrics
  const incomeTransactions = (transactions as any[] || []).filter((t: any) => t.type === 'income');
  const expenseTransactions = (transactions as any[] || []).filter((t: any) => t.type === 'expense');
  
  const totalIncome = incomeTransactions.reduce((sum: number, t: any) => sum + parseFloat(t.amount || 0), 0);
  const totalExpenses = expenseTransactions.reduce((sum: number, t: any) => sum + parseFloat(t.amount || 0), 0);
  const netProfit = totalIncome - totalExpenses;
  const profitMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100) : 0;

  // Prepare monthly financial data
  const monthlyFinancialData = (transactions as any[] || [])
    .filter((transaction: any) => {
      const transactionDate = new Date(transaction.transactionDate);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(selectedPeriod));
      return transactionDate >= cutoffDate;
    })
    .reduce((acc: any, transaction: any) => {
      const month = new Date(transaction.transactionDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!acc[month]) {
        acc[month] = { month, income: 0, expenses: 0, profit: 0 };
      }
      if (transaction.type === 'income') {
        acc[month].income += parseFloat(transaction.amount || 0);
      } else {
        acc[month].expenses += parseFloat(transaction.amount || 0);
      }
      acc[month].profit = acc[month].income - acc[month].expenses;
      return acc;
    }, {});

  const financialTrendData = Object.values(monthlyFinancialData).slice(-12);

  // Prepare expense category breakdown
  const categoryExpenseData = expenseTransactions
    .reduce((acc: any, transaction: any) => {
      const category = transaction.category || 'other';
      if (!acc[category]) {
        acc[category] = { category, amount: 0, count: 0 };
      }
      acc[category].amount += parseFloat(transaction.amount || 0);
      acc[category].count += 1;
      return acc;
    }, {});

  const expenseCategoryData = Object.values(categoryExpenseData);

  // Prepare daily cash flow
  const dailyCashFlowData = (transactions as any[] || [])
    .filter((transaction: any) => {
      const transactionDate = new Date(transaction.transactionDate);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30);
      return transactionDate >= cutoffDate;
    })
    .reduce((acc: any, transaction: any) => {
      const date = new Date(transaction.transactionDate).toLocaleDateString();
      if (!acc[date]) {
        acc[date] = { date, income: 0, expenses: 0, net: 0 };
      }
      if (transaction.type === 'income') {
        acc[date].income += parseFloat(transaction.amount || 0);
      } else {
        acc[date].expenses += parseFloat(transaction.amount || 0);
      }
      acc[date].net = acc[date].income - acc[date].expenses;
      return acc;
    }, {});

  const cashFlowData = Object.values(dailyCashFlowData).slice(-14);

  const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#5856D6', '#00C7BE'];

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'salaries': return 'Salaries';
      case 'utilities': return 'Utilities';
      case 'supplies': return 'Supplies';
      case 'rent': return 'Rent';
      case 'marketing': return 'Marketing';
      case 'maintenance': return 'Maintenance';
      case 'other': return 'Other';
      default: return category;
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

  if (transactionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Loading financial reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Financial Reports</h2>
          <p className="text-gray-600">Revenue, expenses, profit analysis, and cash flow management</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-financial">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem 
              onClick={() => onExportCSV(
                (transactions as any[] || []).map(transaction => ({
                  'Date': transaction.transactionDate,
                  'Type': transaction.type,
                  'Amount': Number(transaction.amount).toFixed(2),
                  'Description': transaction.description,
                  'Category': transaction.category || 'N/A',
                  'Payment Method': getPaymentMethodLabel(transaction.paymentMethod)
                })), 
                'financial-transactions-report'
              )}
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Download CSV
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onExportPDF(
                (transactions as any[] || []).map(transaction => ({
                  'Date': transaction.transactionDate,
                  'Type': transaction.type,
                  'Amount': Number(transaction.amount).toFixed(2),
                  'Description': transaction.description,
                  'Category': transaction.category || 'N/A',
                  'Payment Method': getPaymentMethodLabel(transaction.paymentMethod)
                })), 
                'financial-transactions-report',
                'Financial Transactions Report'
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
                <p className="text-gray-500 text-sm">Total Income</p>
                <p className="text-2xl font-bold text-apple-green">{formatCurrency(totalIncome)}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-apple-green" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Expenses</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Net Profit</p>
                <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-apple-green' : 'text-red-600'}`}>
                  {formatCurrency(netProfit)}
                </p>
              </div>
              <DollarSign className={`w-8 h-8 ${netProfit >= 0 ? 'text-apple-green' : 'text-red-600'}`} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Profit Margin</p>
                <p className={`text-2xl font-bold ${profitMargin >= 0 ? 'text-apple-green' : 'text-red-600'}`}>
                  {profitMargin.toFixed(1)}%
                </p>
              </div>
              <BarChart3 className={`w-8 h-8 ${profitMargin >= 0 ? 'text-apple-green' : 'text-red-600'}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Financial Trend</span>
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
            <CardDescription>Income, expenses, and profit over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financialTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => [formatCurrency(value)]} />
                  <Area type="monotone" dataKey="income" stackId="1" stroke="#34C759" fill="#34C759" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="expenses" stackId="2" stroke="#FF3B30" fill="#FF3B30" fillOpacity={0.6} />
                  <Line type="monotone" dataKey="profit" stroke="#007AFF" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Expense Categories */}
        <Card>
          <CardHeader>
            <CardTitle>Expense Breakdown</CardTitle>
            <CardDescription>Spending by category</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategoryData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="amount"
                    label={({ category, amount }) => `${getCategoryLabel(category)}: ${formatCurrency(amount)}`}
                  >
                    {expenseCategoryData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Daily Cash Flow */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Cash Flow</CardTitle>
            <CardDescription>Last 14 days income vs expenses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => [formatCurrency(value)]} />
                  <Bar dataKey="income" fill="#34C759" />
                  <Bar dataKey="expenses" fill="#FF3B30" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-apple-blue" />
              Payment Methods
            </CardTitle>
            <CardDescription>Revenue breakdown by payment method</CardDescription>
          </CardHeader>
          <CardContent>
            {paymentMethodsLoading ? (
              <div className="text-center py-4">Loading...</div>
            ) : (paymentMethods as any[] || []).length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No payment method data available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(paymentMethods as any[]).map((method: any) => (
                  <div key={method.method} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-apple-blue rounded-full"></div>
                      <div>
                        <div className="font-medium">{getPaymentMethodLabel(method.method)}</div>
                        <div className="text-sm text-gray-600">{method.count} transactions</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-lg">{formatCurrency(method.total)}</div>
                      <div className="text-sm text-gray-600">
                        Avg: {formatCurrency(method.total / method.count)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Latest financial activity</CardDescription>
        </CardHeader>
        <CardContent>
          {(transactions as any[] || []).length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No transactions recorded</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(transactions as any[]).slice(0, 10).map((transaction: any) => (
                <div key={transaction.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${transaction.type === 'income' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <div>
                      <div className="font-medium">{transaction.description}</div>
                      <div className="text-sm text-gray-600">
                        {transaction.transactionDate} • {getCategoryLabel(transaction.category)} • {getPaymentMethodLabel(transaction.paymentMethod)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-bold text-lg ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </div>
                    <Badge variant={transaction.type === 'income' ? 'default' : 'secondary'}>
                      {transaction.type}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}