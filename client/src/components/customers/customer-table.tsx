import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Plus, Eye, Edit, Calendar } from "lucide-react";
import CustomerForm from "./customer-form";
import type { Customer } from "@shared/schema";

export default function CustomerTable() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);

  const { data: customers, isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const filteredCustomers = customers?.filter((customer) =>
    `${customer.firstName} ${customer.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm)
  ) || [];

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  if (isLoading) {
    return (
      <Card className="bg-white rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="h-96 bg-gray-100 rounded-lg animate-pulse"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg lg:text-xl font-semibold">Customer Database</h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1 sm:flex-none">
                <Input
                  type="text"
                  placeholder="Search customers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              </div>
              <Button 
                onClick={() => setShowCustomerForm(true)}
                className="bg-apple-blue text-white hover:bg-blue-600 w-full sm:w-auto"
                size="sm"
              >
                <Plus className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Add Customer</span>
                <span className="sm:hidden">Add</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="px-3 sm:px-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="hidden md:table-header-group">
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="hidden lg:table-cell">Preferences</TableHead>
                  <TableHead className="hidden lg:table-cell">Joined</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer: any) => (
                  <TableRow key={customer.id} className="hover:bg-gray-50">
                    {/* Mobile Card Layout */}
                    <TableCell className="md:hidden" colSpan={5}>
                      <div className="space-y-3 p-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-apple-blue rounded-full flex items-center justify-center text-white font-semibold text-sm mr-3">
                              {getInitials(customer.firstName, customer.lastName)}
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {customer.firstName} {customer.lastName}
                              </p>
                              {customer.phone && (
                                <p className="text-xs text-gray-500">{customer.phone}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-1">
                            <Button variant="ghost" size="sm" className="text-apple-blue hover:bg-apple-blue hover:bg-opacity-10 h-8 w-8 p-0">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => setEditingCustomer(customer)}
                              className="text-apple-blue hover:bg-apple-blue hover:bg-opacity-10 h-8 w-8 p-0"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {customer.email && (
                          <p className="text-xs text-gray-500 ml-13">{customer.email}</p>
                        )}
                      </div>
                    </TableCell>

                    {/* Desktop Table Layout */}
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-apple-blue rounded-full flex items-center justify-center text-white font-semibold text-sm mr-3">
                          {getInitials(customer.firstName, customer.lastName)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {customer.firstName} {customer.lastName}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div>
                        {customer.phone && (
                          <p className="text-sm">{customer.phone}</p>
                        )}
                        {customer.email && (
                          <p className="text-xs text-gray-500 truncate max-w-[200px]">{customer.email}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <p className="text-sm text-gray-600 truncate max-w-[150px]">
                        {customer.preferences || "No preferences set"}
                      </p>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <p className="text-sm">
                        {new Date(customer.createdAt).toLocaleDateString()}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex space-x-2">
                        <Button variant="ghost" size="sm" className="text-apple-blue hover:bg-apple-blue hover:bg-opacity-10">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-apple-blue hover:bg-apple-blue hover:bg-opacity-10">
                          <Calendar className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-gray-500 hover:bg-gray-100"
                          onClick={() => {
                            setEditingCustomer(customer);
                            setShowCustomerForm(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {filteredCustomers.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500">
                  {searchTerm ? "No customers found matching your search" : "No customers yet"}
                </p>
                {!searchTerm && (
                  <Button 
                    onClick={() => setShowCustomerForm(true)}
                    variant="outline"
                    className="mt-4"
                  >
                    Add First Customer
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <CustomerForm 
        open={showCustomerForm}
        onOpenChange={(open) => {
          setShowCustomerForm(open);
          if (!open) {
            setEditingCustomer(null);
          }
        }}
        customer={editingCustomer}
      />
    </>
  );
}
