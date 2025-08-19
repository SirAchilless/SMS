import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Appointments from "@/pages/appointments";
import Customers from "@/pages/customers";
import Staff from "@/pages/staff";
import Services from "@/pages/services";
import Inventory from "@/pages/inventory";
import Finances from "@/pages/finances";
import Reports from "@/pages/reports";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const userRole = (user as any)?.role || 'staff';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-apple-gray flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-apple-blue"></div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          {/* Admin routes */}
          {userRole === 'admin' && (
            <>
              <Route path="/" component={Dashboard} />
              <Route path="/staff" component={Staff} />
              <Route path="/inventory" component={Inventory} />
              <Route path="/finances" component={Finances} />
              <Route path="/reports" component={Reports} />
            </>
          )}
          
          {/* Staff routes - now includes dashboard access */}
          {userRole === 'staff' && (
            <>
              <Route path="/" component={Dashboard} />
              <Route path="/dashboard" component={Dashboard} />
            </>
          )}
          
          {/* Shared routes for both admin and staff */}
          <Route path="/appointments" component={Appointments} />
          <Route path="/customers" component={Customers} />
          <Route path="/services" component={Services} />
          
          {/* Block access to admin-only routes for staff */}
          {userRole === 'staff' && (
            <>
              <Route path="/staff">{() => <Redirect to="/appointments" />}</Route>
              <Route path="/inventory">{() => <Redirect to="/appointments" />}</Route>
              <Route path="/finances">{() => <Redirect to="/appointments" />}</Route>
              <Route path="/reports">{() => <Redirect to="/appointments" />}</Route>
            </>
          )}
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading || !isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-apple-gray">
      {/* Desktop sidebar - hidden on mobile */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-apple-gray p-3 sm:p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppLayout>
          <Router />
        </AppLayout>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
