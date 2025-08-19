import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Package, Users, FileText, Minus, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import InventoryTable from "@/components/inventory/inventory-table";
import VendorTable from "@/components/inventory/vendor-table";
import VendorInvoiceTable from "@/components/inventory/vendor-invoice-table";
import ConsumptionForm from "@/components/inventory/consumption-form";

export default function Inventory() {
  const [showInventoryForm, setShowInventoryForm] = useState(false);
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showConsumptionForm, setShowConsumptionForm] = useState(false);
  const [activeTab, setActiveTab] = useState("inventory");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const queryClient = useQueryClient();

  const handleAddItem = () => {
    if (activeTab === "inventory") {
      setShowInventoryForm(true);
    } else if (activeTab === "vendors") {
      setShowVendorForm(true);
    } else if (activeTab === "invoices") {
      setShowInvoiceForm(true);
    }
  };

  const getAddButtonText = () => {
    switch (activeTab) {
      case "inventory":
        return "Add Item";
      case "vendors":
        return "Add Vendor";
      case "invoices":
        return "Record Invoice";
      default:
        return "Add";
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['/api/inventory'] }),
        queryClient.invalidateQueries({ queryKey: ['/api/inventory/low-stock'] }),
        queryClient.invalidateQueries({ queryKey: ['/api/vendors'] }),
        queryClient.invalidateQueries({ queryKey: ['/api/vendor-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['/api/vendor-invoices/unpaid'] })
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-apple-dark">Inventory Management</h2>
          <p className="text-gray-500">Manage stock, vendors, and purchase invoices</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleRefresh}
            variant="outline"
            disabled={isRefreshing}
            className="border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {activeTab === "inventory" && (
            <Button 
              onClick={() => setShowConsumptionForm(true)}
              variant="outline"
              className="border-red-200 text-red-700 hover:bg-red-50"
            >
              <Minus className="w-4 h-4 mr-2" />
              Record Consumption
            </Button>
          )}
          <Button 
            onClick={handleAddItem}
            className="bg-apple-blue text-white hover:bg-blue-600 transition-colors duration-200"
          >
            <Plus className="w-4 h-4 mr-2" />
            {getAddButtonText()}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="inventory" className="flex items-center gap-2">
            <Package className="w-4 h-4" />
            Inventory Items
          </TabsTrigger>
          <TabsTrigger value="vendors" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Vendors
          </TabsTrigger>
          <TabsTrigger value="invoices" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Vendor Invoices
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inventory" className="space-y-4">
          <InventoryTable 
            showForm={showInventoryForm}
            onShowFormChange={setShowInventoryForm}
          />
        </TabsContent>

        <TabsContent value="vendors" className="space-y-4">
          <VendorTable 
            showForm={showVendorForm}
            onShowFormChange={setShowVendorForm}
          />
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <VendorInvoiceTable 
            showForm={showInvoiceForm}
            onShowFormChange={setShowInvoiceForm}
          />
        </TabsContent>
      </Tabs>

      <ConsumptionForm 
        open={showConsumptionForm}
        onOpenChange={setShowConsumptionForm}
      />
    </div>
  );
}