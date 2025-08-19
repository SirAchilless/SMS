import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Bell, Plus, Menu, BarChart3 } from "lucide-react";
import { useState } from "react";
import AppointmentForm from "@/components/appointments/appointment-form";
import MobileNavigation from "@/components/layout/mobile-navigation";

const pageData = {
  "/": {
    title: "Dashboard",
    subtitle: "Overview of your barber shop"
  },
  "/appointments": {
    title: "Appointments",
    subtitle: "Manage your booking schedule"
  },
  "/customers": {
    title: "Customers",
    subtitle: "Customer database and profiles"
  },
  "/staff": {
    title: "Staff",
    subtitle: "Team management and schedules"
  },
  "/services": {
    title: "Services",
    subtitle: "Service catalog and pricing"
  },
  "/finances": {
    title: "Finances",
    subtitle: "Income, expenses, and profitability"
  },
  "/inventory": {
    title: "Inventory",
    subtitle: "Stock management and vendor invoices"
  },
  "/reports": {
    title: "Reports",
    subtitle: "Analytics and business insights"
  }
};

export default function Header() {
  const [location] = useLocation();
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const currentPage = pageData[location as keyof typeof pageData] || pageData["/"];

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-3 sm:px-4 lg:px-6 py-3 lg:py-4">
        <div className="flex items-center justify-between">
          {/* Mobile menu button and logo */}
          <div className="flex items-center space-x-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <MobileNavigation onClose={() => setMobileMenuOpen(false)} />
              </SheetContent>
            </Sheet>
            
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center space-x-2">
              <div className="w-8 h-8 bg-apple-blue rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-apple-dark text-lg">BarberPro</span>
            </div>
          </div>

          {/* Page title - hidden on small screens when menu is present */}
          <div className="hidden sm:block lg:block">
            <h2 className="text-xl lg:text-2xl font-bold text-apple-dark">{currentPage.title}</h2>
            <p className="text-gray-500 text-xs lg:text-sm hidden md:block">{currentPage.subtitle}</p>
          </div>
          
          {/* Actions */}
          <div className="flex items-center space-x-2 lg:space-x-4">
            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200 hidden sm:block">
              <Bell className="w-4 h-4 lg:w-5 lg:h-5 text-gray-600" />
            </button>
            <Button 
              onClick={() => setShowAppointmentForm(true)}
              size="sm"
              className="bg-apple-blue text-white hover:bg-blue-600 transition-colors duration-200"
            >
              <Plus className="w-4 h-4 lg:mr-2" />
              <span className="hidden lg:inline">New Appointment</span>
            </Button>
          </div>
        </div>
      </header>

      <AppointmentForm 
        open={showAppointmentForm}
        onOpenChange={setShowAppointmentForm}
      />
    </>
  );
}
