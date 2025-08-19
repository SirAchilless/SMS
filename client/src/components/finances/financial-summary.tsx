import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export default function FinancialSummary() {
  const { data: transactions, isLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="bg-white rounded-xl shadow-sm animate-pulse">
            <CardContent className="p-6">
              <div className="h-24 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(amount);

  // Calculate current month's financials
  const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM format
  const currentMonthTransactions = (transactions as any[] | undefined)?.filter((transaction: any) => 
    transaction.transactionDate.startsWith(currentMonth)
  ) || [];

  const monthlyIncome = currentMonthTransactions
    .filter((t: any) => t.type === 'income')
    .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

  const monthlyExpenses = currentMonthTransactions
    .filter((t: any) => t.type === 'expense')
    .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

  const netProfit = monthlyIncome - monthlyExpenses;
  const profitMargin = monthlyIncome > 0 ? (netProfit / monthlyIncome) * 100 : 0;

  // Calculate expense breakdown
  const expensesByCategory = currentMonthTransactions
    .filter((t: any) => t.type === 'expense')
    .reduce((acc: any, t: any) => {
      const category = t.category || 'other';
      acc[category] = (acc[category] || 0) + Number(t.amount);
      return acc;
    }, {});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Income Summary */}
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-apple-green">Income</h3>
            <TrendingUp className="w-5 h-5 text-apple-green" />
          </div>
          <p className="text-3xl font-bold text-apple-green mb-2">
            {formatCurrency(monthlyIncome)}
          </p>
          <p className="text-sm text-gray-500">This month</p>
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Services</span>
              <span>{formatCurrency(monthlyIncome)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Expenses Summary */}
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-apple-red">Expenses</h3>
            <TrendingDown className="w-5 h-5 text-apple-red" />
          </div>
          <p className="text-3xl font-bold text-apple-red mb-2">
            {formatCurrency(monthlyExpenses)}
          </p>
          <p className="text-sm text-gray-500">This month</p>
          <div className="mt-4 space-y-2">
            {Object.entries(expensesByCategory).map(([category, amount]) => (
              <div key={category} className="flex justify-between text-sm">
                <span className="capitalize">{category.replace('_', ' ')}</span>
                <span>{formatCurrency(Number(amount))}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {/* Net Profit */}
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-apple-dark">Net Profit</h3>
            <DollarSign className="w-5 h-5 text-apple-blue" />
          </div>
          <p className="text-3xl font-bold text-apple-blue mb-2">
            {formatCurrency(netProfit)}
          </p>
          <p className="text-sm text-gray-500">{profitMargin.toFixed(1)}% margin</p>
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-apple-blue h-2 rounded-full" 
                style={{ width: `${Math.min(Math.max(profitMargin, 0), 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Profit margin trend</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
