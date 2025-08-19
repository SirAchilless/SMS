import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { UserCheck, Shield, Users, Calendar, Scissors, BarChart3, DollarSign, TrendingUp } from "lucide-react";

export default function RoleSelection() {
  const [selectedRole, setSelectedRole] = useState<'staff' | 'admin' | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const selectRoleMutation = useMutation({
    mutationFn: async (role: 'staff' | 'admin') => {
      await apiRequest('/api/auth/select-role', 'POST', { role });
    },
    onSuccess: () => {
      toast({
        title: "Role Selected",
        description: "Your role has been set successfully. Redirecting...",
      });
      // Invalidate user data to refetch with new role
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to set role. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRoleSelection = () => {
    if (selectedRole) {
      selectRoleMutation.mutate(selectedRole);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-apple-blue/5 to-apple-gray flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-apple-blue rounded-xl flex items-center justify-center">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-apple-blue">BarberPro</h1>
          </div>
          <p className="text-xl text-gray-600">Welcome! Please select your role to continue.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Staff Card */}
          <Card 
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
              selectedRole === 'staff' 
                ? 'ring-2 ring-apple-blue border-apple-blue' 
                : 'hover:border-apple-blue/50'
            }`}
            onClick={() => setSelectedRole('staff')}
          >
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <UserCheck className="w-8 h-8 text-blue-600" />
              </div>
              <CardTitle className="text-2xl">Staff Member</CardTitle>
              <CardDescription className="text-lg">
                Access appointment management, customer records, and service catalog
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <h4 className="font-semibold text-gray-800 mb-2">What you can do:</h4>
                <div className="flex items-center space-x-3 text-gray-600">
                  <Calendar className="w-5 h-5 text-blue-500" />
                  <span>Manage Appointments</span>
                </div>
                <div className="flex items-center space-x-3 text-gray-600">
                  <Users className="w-5 h-5 text-blue-500" />
                  <span>Access Customer Records</span>
                </div>
                <div className="flex items-center space-x-3 text-gray-600">
                  <Scissors className="w-5 h-5 text-blue-500" />
                  <span>View Service Catalog</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Admin Card */}
          <Card 
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
              selectedRole === 'admin' 
                ? 'ring-2 ring-apple-blue border-apple-blue' 
                : 'hover:border-apple-blue/50'
            }`}
            onClick={() => setSelectedRole('admin')}
          >
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl">Administrator</CardTitle>
              <CardDescription className="text-lg">
                Full access to all features including analytics, staff management, and finances
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <h4 className="font-semibold text-gray-800 mb-2">Everything staff can do, plus:</h4>
                <div className="flex items-center space-x-3 text-gray-600">
                  <BarChart3 className="w-5 h-5 text-green-500" />
                  <span>View Dashboard & Analytics</span>
                </div>
                <div className="flex items-center space-x-3 text-gray-600">
                  <UserCheck className="w-5 h-5 text-green-500" />
                  <span>Manage Staff Members</span>
                </div>
                <div className="flex items-center space-x-3 text-gray-600">
                  <DollarSign className="w-5 h-5 text-green-500" />
                  <span>Access Financial Management</span>
                </div>
                <div className="flex items-center space-x-3 text-gray-600">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <span>Generate Reports</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-center mt-8">
          <Button 
            onClick={handleRoleSelection}
            disabled={!selectedRole || selectRoleMutation.isPending}
            size="lg"
            className="px-12 py-3 text-lg"
          >
            {selectRoleMutation.isPending ? "Setting up..." : `Continue as ${selectedRole === 'admin' ? 'Administrator' : 'Staff Member'}`}
          </Button>
        </div>
      </div>
    </div>
  );
}