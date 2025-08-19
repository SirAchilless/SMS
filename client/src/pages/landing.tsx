import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { BarChart3, User, Lock, Shield, UserCheck } from "lucide-react";

export default function Landing() {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: async (credentials: { userId: string; password: string }) => {
      await apiRequest('POST', '/api/auth/login', credentials);
    },
    onSuccess: () => {
      toast({
        title: "Login Successful",
        description: "Welcome to BarberPro!",
      });
      // Invalidate user data to refetch with new authentication
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      toast({
        title: "Login Failed",
        description: "Invalid credentials. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (userId && password) {
      loginMutation.mutate({ userId, password });
    }
  };

  const fillCredentials = (userType: 'admin' | 'staff') => {
    if (userType === 'admin') {
      setUserId('admin');
      setPassword('admin123');
    } else {
      setUserId('staff');
      setPassword('staff123');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-apple-blue/5 to-apple-gray flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-apple-blue rounded-2xl flex items-center justify-center mb-6">
              <BarChart3 className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-apple-blue mb-2">BarberPro</h1>
          <p className="text-xl text-gray-600 mb-8">Professional Shop Management System</p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Login Form */}
          <Card className="w-full">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Sign In</CardTitle>
              <CardDescription>Enter your credentials to access the system</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="userId">User ID</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="userId"
                      type="text"
                      placeholder="Enter your User ID"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                
                <Button 
                  type="submit"
                  className="w-full py-2"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "Signing In..." : "Sign In"}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          {/* Demo Credentials */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Demo Accounts</CardTitle>
              <CardDescription>Use these credentials to test different access levels</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <Shield className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-800">Administrator</h3>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fillCredentials('admin')}
                    className="text-xs"
                  >
                    Use These
                  </Button>
                </div>
                <div className="text-sm text-green-700 space-y-1">
                  <p><strong>User ID:</strong> admin</p>
                  <p><strong>Password:</strong> admin123</p>
                </div>
                <p className="text-xs text-green-600 mt-2">Full access to all features</p>
              </div>
              
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <UserCheck className="w-5 h-5 text-blue-600" />
                    <h3 className="font-semibold text-blue-800">Staff Member</h3>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fillCredentials('staff')}
                    className="text-xs"
                  >
                    Use These
                  </Button>
                </div>
                <div className="text-sm text-blue-700 space-y-1">
                  <p><strong>User ID:</strong> staff</p>
                  <p><strong>Password:</strong> staff123</p>
                </div>
                <p className="text-xs text-blue-600 mt-2">Access to Appointments, Customers & Services</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}