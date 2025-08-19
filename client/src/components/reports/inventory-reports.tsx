import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  Package,
  TrendingDown,
  AlertTriangle,
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

interface InventoryReportsProps {
  onExportCSV: (data: any[], filename: string) => void;
  onExportPDF: (data: any[], filename: string, title: string) => void;
}

export default function InventoryReports({ onExportCSV, onExportPDF }: InventoryReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState("30");

  const { data: inventory, isLoading: inventoryLoading } = useQuery({
    queryKey: ['/api/inventory'],
  });

  const { data: consumptions, isLoading: consumptionsLoading } = useQuery({
    queryKey: ['/api/inventory-consumptions'],
  });

  const { data: lowStock, isLoading: lowStockLoading } = useQuery({
    queryKey: ['/api/inventory/low-stock'],
  });

  const { data: vendorInvoices, isLoading: vendorInvoicesLoading } = useQuery({
    queryKey: ['/api/vendor-invoices'],
  });

  const formatCurrency = (amount: number | string) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR' 
    }).format(Number(amount));

  // Calculate inventory metrics
  const totalItems = (inventory as any[] || []).length;
  const totalValue = (inventory as any[] || []).reduce((sum: number, item: any) => 
    sum + (parseFloat(item.unitCost || 0) * parseInt(item.currentStock || 0)), 0);
  const lowStockItems = (lowStock as any[] || []).length;

  // Prepare consumption trend data
  const consumptionTrendData = (consumptions as any[] || [])
    .filter((consumption: any) => {
      const consumptionDate = new Date(consumption.consumptionDate);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(selectedPeriod));
      return consumptionDate >= cutoffDate;
    })
    .reduce((acc: any, consumption: any) => {
      const date = new Date(consumption.consumptionDate).toLocaleDateString();
      if (!acc[date]) {
        acc[date] = { date, quantity: 0, count: 0 };
      }
      acc[date].quantity += consumption.quantity;
      acc[date].count += 1;
      return acc;
    }, {});

  const consumptionChartData = Object.values(consumptionTrendData).slice(-10);

  // Prepare category breakdown
  const categoryData = (inventory as any[] || [])
    .reduce((acc: any, item: any) => {
      const category = item.category || 'Other';
      if (!acc[category]) {
        acc[category] = { category, items: 0, value: 0 };
      }
      acc[category].items += 1;
      acc[category].value += parseFloat(item.unitCost || 0) * parseInt(item.currentStock || 0);
      return acc;
    }, {});

  const categoryChartData = Object.values(categoryData);

  // Prepare consumption by reason
  const reasonData = (consumptions as any[] || [])
    .reduce((acc: any, consumption: any) => {
      const reason = consumption.reason || 'Other';
      if (!acc[reason]) {
        acc[reason] = { reason, count: 0, quantity: 0 };
      }
      acc[reason].count += 1;
      acc[reason].quantity += consumption.quantity;
      return acc;
    }, {});

  const reasonChartData = Object.values(reasonData);

  const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#5856D6', '#00C7BE'];

  if (inventoryLoading || consumptionsLoading || vendorInvoicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Loading inventory reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Inventory Reports</h2>
          <p className="text-gray-600">Stock levels, consumption trends, and inventory analytics</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2" data-testid="button-export-inventory">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem 
              onClick={() => onExportCSV(
                (inventory as any[] || []).map(item => ({
                  'Item Name': item.name,
                  'Category': item.category || 'Other',
                  'Current Stock': item.currentStock,
                  'Unit': item.unit,
                  'Unit Cost': formatCurrency(item.unitCost || 0),
                  'Total Value': formatCurrency((item.unitCost || 0) * (item.currentStock || 0)),
                  'Min Stock Level': item.minStockLevel,
                  'Status': item.currentStock <= item.minStockLevel ? 'Low Stock' : 'In Stock'
                })), 
                'inventory-report'
              )}
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Download CSV
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onExportPDF(
                (inventory as any[] || []).map(item => ({
                  'Item Name': item.name,
                  'Category': item.category || 'Other',
                  'Current Stock': item.currentStock,
                  'Unit Cost': Number(item.unitCost || 0).toFixed(2),
                  'Total Value': Number((item.unitCost || 0) * (item.currentStock || 0)).toFixed(2)
                })), 
                'inventory-report',
                'Inventory Report'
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
                <p className="text-gray-500 text-sm">Total Items</p>
                <p className="text-2xl font-bold text-gray-900">{totalItems}</p>
              </div>
              <Package className="w-8 h-8 text-apple-blue" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Value</p>
                <p className="text-2xl font-bold text-apple-green">{formatCurrency(totalValue)}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-apple-green" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Low Stock Items</p>
                <p className="text-2xl font-bold text-red-600">{lowStockItems}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Consumptions</p>
                <p className="text-2xl font-bold text-apple-orange">{(consumptions as any[] || []).length}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-apple-orange" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Consumption Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Consumption Trend</span>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            </CardTitle>
            <CardDescription>Daily inventory consumption over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={consumptionChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="quantity" stroke="#007AFF" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory by Category</CardTitle>
            <CardDescription>Value distribution across categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                  >
                    {categoryChartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Value']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {categoryChartData.map((category: any, index: number) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center">
                    <div 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="truncate max-w-[120px]" title={category.category}>{category.category}</span>
                  </div>
                  <span className="font-medium">{formatCurrency(category.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Consumption by Reason */}
        <Card>
          <CardHeader>
            <CardTitle>Consumption by Reason</CardTitle>
            <CardDescription>Why inventory is being consumed</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reasonChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="reason" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#34C759" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Low Stock Alert
            </CardTitle>
            <CardDescription>Items requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockLoading ? (
              <div className="text-center py-4">Loading...</div>
            ) : (lowStock as any[] || []).length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">All items are adequately stocked</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(lowStock as any[]).slice(0, 5).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border border-red-200 rounded-lg bg-red-50">
                    <div>
                      <div className="font-medium text-gray-900">{item.name}</div>
                      <div className="text-sm text-gray-600">Current: {item.currentStock} {item.unit}</div>
                    </div>
                    <Badge variant="destructive">
                      Low Stock
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Vendor Invoice Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-apple-blue" />
            Vendor Invoice Transactions
          </CardTitle>
          <CardDescription>Complete vendor invoice history and inventory purchases</CardDescription>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Export Invoices
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => onExportCSV(
                    (vendorInvoices as any[] || []).map(invoice => ({
                      'Invoice Number': invoice.invoiceNumber,
                      'Vendor': invoice.vendor?.name || 'Unknown Vendor',
                      'Date': new Date(invoice.invoiceDate).toLocaleDateString(),
                      'Total Amount': `₹${Number(invoice.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                      'Paid Amount': `₹${Number(invoice.paidAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                      'Status': invoice.status.toUpperCase(),
                      'Payment Method': invoice.paymentMethod || 'N/A',
                      'Due Date': invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'
                    })), 
                    'vendor-invoices-report'
                  )}
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onExportPDF(
                    (vendorInvoices as any[] || []).map(invoice => ({
                      'Invoice Number': invoice.invoiceNumber,
                      'Vendor': invoice.vendor?.name || 'Unknown Vendor',
                      'Date': new Date(invoice.invoiceDate).toLocaleDateString(),
                      'Total Amount': `₹${Number(invoice.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                      'Status': invoice.status.toUpperCase()
                    })), 
                    'vendor-invoices-report',
                    'Vendor Invoices Report'
                  )}
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent>
          {vendorInvoicesLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
              <p className="text-gray-600">Loading vendor invoices...</p>
            </div>
          ) : (vendorInvoices as any[] || []).length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No vendor invoices found</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {(vendorInvoices as any[]).length}
                  </div>
                  <div className="text-sm text-gray-600">Total Invoices</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {(vendorInvoices as any[]).filter(invoice => invoice.status === 'paid').length}
                  </div>
                  <div className="text-sm text-gray-600">Paid Invoices</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {(vendorInvoices as any[]).filter(invoice => invoice.status === 'pending').length}
                  </div>
                  <div className="text-sm text-gray-600">Pending Invoices</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-lg font-semibold text-purple-600">
                    {formatCurrency((vendorInvoices as any[]).reduce((sum, invoice) => sum + Number(invoice.totalAmount), 0))}
                  </div>
                  <div className="text-sm text-gray-600">Total Value</div>
                </div>
              </div>

              {/* Invoices Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {(vendorInvoices as any[])
                        .sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime())
                        .map((invoice: any) => (
                        <tr key={invoice.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {invoice.invoiceNumber}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                            {invoice.vendor?.name || 'Unknown Vendor'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(invoice.invoiceDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <Badge variant={
                              invoice.status === 'paid' ? 'default' : 
                              invoice.status === 'pending' ? 'secondary' : 'destructive'
                            } className={
                              invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                              invoice.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }>
                              {invoice.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                            {formatCurrency(invoice.totalAmount)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-right font-medium text-green-600">
                            {formatCurrency(invoice.paidAmount || 0)}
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

      {/* Inventory Consumption Records */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-orange-500" />
            Inventory Consumption Records
          </CardTitle>
          <CardDescription>Detailed history of inventory usage and consumption</CardDescription>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Export Consumptions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  onClick={() => onExportCSV(
                    (consumptions as any[] || []).map(consumption => ({
                      'Date': new Date(consumption.consumptionDate).toLocaleDateString(),
                      'Item': consumption.itemName,
                      'Quantity': consumption.quantity,
                      'Unit': consumption.unit || 'units',
                      'Reason': consumption.reason || 'N/A',
                      'Notes': consumption.notes || 'N/A',
                      'Recorded By': consumption.recordedBy || 'System'
                    })), 
                    'inventory-consumptions-report'
                  )}
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onExportPDF(
                    (consumptions as any[] || []).map(consumption => ({
                      'Date': new Date(consumption.consumptionDate).toLocaleDateString(),
                      'Item': consumption.itemName,
                      'Quantity': consumption.quantity,
                      'Reason': consumption.reason || 'N/A'
                    })), 
                    'inventory-consumptions-report',
                    'Inventory Consumptions Report'
                  )}
                >
                  <FilePdf className="w-4 h-4 mr-2" />
                  PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent>
          {consumptionsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-apple-blue mx-auto mb-4"></div>
              <p className="text-gray-600">Loading consumption records...</p>
            </div>
          ) : (consumptions as any[] || []).length === 0 ? (
            <div className="text-center py-12">
              <TrendingDown className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No consumption records found</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {(consumptions as any[]).length}
                  </div>
                  <div className="text-sm text-gray-600">Total Records</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {(consumptions as any[]).reduce((sum, c) => sum + Number(c.quantity || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Quantity</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {new Set((consumptions as any[]).map(c => c.itemId)).size}
                  </div>
                  <div className="text-sm text-gray-600">Unique Items</div>
                </div>
              </div>

              {/* Consumptions Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reason</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {(consumptions as any[])
                        .sort((a, b) => new Date(b.consumptionDate).getTime() - new Date(a.consumptionDate).getTime())
                        .map((consumption: any) => (
                        <tr key={consumption.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(consumption.consumptionDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {consumption.itemName}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-right font-medium text-orange-600">
                            {consumption.quantity} {consumption.unit || 'units'}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            <Badge variant="outline" className="capitalize">
                              {consumption.reason || 'N/A'}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-500">
                            <div className="max-w-xs truncate" title={consumption.notes}>
                              {consumption.notes || 'No notes'}
                            </div>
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
    </div>
  );
}