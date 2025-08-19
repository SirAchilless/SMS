import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireRole, authenticateUser } from "./simpleAuth";
import {
  insertCustomerSchema,
  insertStaffSchema,
  insertServiceSchema,
  insertAppointmentSchema,
  insertTransactionSchema,
  vendorPaymentSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { userId, password } = req.body;
      
      if (!userId || !password) {
        return res.status(400).json({ message: "User ID and password are required" });
      }
      
      const user = authenticateUser(userId, password);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Set session
      (req.session as any).user = user;
      
      res.json({ message: "Login successful" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
  
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const sessionUser = (req.session as any).user;
      const user = await storage.getUser(sessionUser.id);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Could not log out" });
      }
      res.json({ message: "Logout successful" });
    });
  });


  // Dashboard routes (Admin and Staff)
  app.get('/api/dashboard/metrics', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching dashboard metrics:", error);
      res.status(500).json({ message: "Failed to fetch dashboard metrics" });
    }
  });

  app.get('/api/dashboard/revenue', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const revenue = await storage.getRevenueByDate(startDate as string, endDate as string);
      res.json(revenue);
    } catch (error) {
      console.error("Error fetching revenue data:", error);
      res.status(500).json({ message: "Failed to fetch revenue data" });
    }
  });

  app.get('/api/dashboard/popular-services', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const services = await storage.getPopularServices();
      res.json(services);
    } catch (error) {
      console.error("Error fetching popular services:", error);
      res.status(500).json({ message: "Failed to fetch popular services" });
    }
  });

  app.get('/api/dashboard/recent-activity', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const activity = await storage.getRecentActivity();
      res.json(activity);
    } catch (error) {
      console.error("Error fetching recent activity:", error);
      res.status(500).json({ message: "Failed to fetch recent activity" });
    }
  });

  app.get('/api/dashboard/footfall-metrics', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const metrics = await storage.getCustomerFootfallMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching customer footfall metrics:", error);
      res.status(500).json({ message: "Failed to fetch customer footfall metrics" });
    }
  });

  // Customer routes (Admin and Staff)
  app.get('/api/customers', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get('/api/customers/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Error fetching customer:", error);
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post('/api/customers', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Failed to create customer" });
    }
  });

  app.put('/api/customers/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const customerData = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(req.params.id, customerData);
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      res.status(400).json({ message: "Failed to update customer" });
    }
  });

  app.delete('/api/customers/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      await storage.deleteCustomer(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Staff routes 
  // GET staff list - both admin and staff can view to create appointments
  app.get('/api/staff', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const staff = await storage.getStaff();
      res.json(staff);
    } catch (error) {
      console.error("Error fetching staff:", error);
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  app.post('/api/staff', requireRole(['admin']), async (req, res) => {
    try {
      const staffData = insertStaffSchema.parse(req.body);
      const staff = await storage.createStaff(staffData);
      res.status(201).json(staff);
    } catch (error) {
      console.error("Error creating staff:", error);
      res.status(400).json({ message: "Failed to create staff" });
    }
  });

  app.put('/api/staff/:id', requireRole(['admin']), async (req, res) => {
    try {
      const staffData = insertStaffSchema.partial().parse(req.body);
      const staff = await storage.updateStaff(req.params.id, staffData);
      res.json(staff);
    } catch (error) {
      console.error("Error updating staff:", error);
      res.status(400).json({ message: "Failed to update staff" });
    }
  });

  // Service routes (Admin and Staff)
  app.get('/api/services', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const services = await storage.getServices();
      res.json(services);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ message: "Failed to fetch services" });
    }
  });

  app.post('/api/services', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const serviceData = insertServiceSchema.parse(req.body);
      const service = await storage.createService(serviceData);
      res.status(201).json(service);
    } catch (error) {
      console.error("Error creating service:", error);
      res.status(400).json({ message: "Failed to create service" });
    }
  });

  app.put('/api/services/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const serviceData = insertServiceSchema.partial().parse(req.body);
      const service = await storage.updateService(req.params.id, serviceData);
      res.json(service);
    } catch (error) {
      console.error("Error updating service:", error);
      res.status(400).json({ message: "Failed to update service" });
    }
  });

  app.patch('/api/services/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const serviceData = insertServiceSchema.partial().parse(req.body);
      const service = await storage.updateService(req.params.id, serviceData);
      res.json(service);
    } catch (error) {
      console.error("Error updating service:", error);
      res.status(400).json({ message: "Failed to update service" });
    }
  });

  // Appointment routes (Admin and Staff)
  app.get('/api/appointments', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const appointments = await storage.getAppointments();
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.get('/api/appointments/date/:date', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const appointments = await storage.getAppointmentsByDate(req.params.date);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments by date:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post('/api/appointments', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const appointmentData = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(appointmentData);
      res.status(201).json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      res.status(400).json({ message: "Failed to create appointment" });
    }
  });

  app.put('/api/appointments/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const appointmentData = insertAppointmentSchema.partial().parse(req.body);
      const appointment = await storage.updateAppointment(req.params.id, appointmentData);
      res.json(appointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      res.status(400).json({ message: "Failed to update appointment" });
    }
  });

  app.delete('/api/appointments/:id', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      await storage.deleteAppointment(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting appointment:", error);
      res.status(500).json({ message: "Failed to delete appointment" });
    }
  });

  app.put('/api/appointments/:id/status', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const appointmentId = req.params.id;
      const { status } = req.body;
      
      if (!status) {
        return res.status(400).json({ message: 'Status is required' });
      }
      
      const appointment = await storage.updateAppointmentStatus(appointmentId, status);
      res.json(appointment);
    } catch (error) {
      console.error('Failed to update appointment status:', error);
      res.status(500).json({ message: 'Failed to update appointment status' });
    }
  });

  app.post('/api/billing/create', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const { appointmentId, customerId, additionalServices, totalAmount, billingDate, paymentMethod, billingNumber } = req.body;
      
      // Mark appointment as billed with billing number
      await storage.markAppointmentAsBilled(appointmentId, billingNumber);
      
      // Create income transaction with billing number
      const transaction = await storage.createTransaction({
        type: 'income',
        amount: totalAmount.toString(),
        description: `Payment for appointment and services - ${billingNumber || 'Billing'}`,
        appointmentId: appointmentId,
        transactionDate: billingDate,
        paymentMethod: paymentMethod || 'cash',
        category: null,
      });
      
      res.json({ 
        message: 'Billing created successfully',
        transaction: transaction,
        billingNumber: billingNumber
      });
    } catch (error) {
      console.error('Failed to create billing:', error);
      res.status(500).json({ message: 'Failed to create billing' });
    }
  });

  app.get('/api/appointments/billed', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const billedAppointments = await storage.getBilledAppointments();
      res.json(billedAppointments);
    } catch (error) {
      console.error('Failed to fetch billed appointments:', error);
      res.status(500).json({ message: 'Failed to fetch billed appointments' });
    }
  });

  app.get('/api/appointments/billed/:startDate/:endDate', requireRole(['admin', 'staff']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const billedAppointments = await storage.getBilledAppointmentsByDateRange(startDate, endDate);
      res.json(billedAppointments);
    } catch (error) {
      console.error('Failed to fetch billed appointments by date range:', error);
      res.status(500).json({ message: 'Failed to fetch billed appointments' });
    }
  });

  // Transaction routes (Admin only)
  app.get('/api/transactions', requireRole(['admin']), async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.get('/api/transactions/:startDate/:endDate', requireRole(['admin']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const transactions = await storage.getTransactionsByDateRange(startDate, endDate);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions by date range:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post('/api/transactions', requireRole(['admin']), async (req, res) => {
    try {
      const transactionData = insertTransactionSchema.parse(req.body);
      const transaction = await storage.createTransaction(transactionData);
      res.status(201).json(transaction);
    } catch (error) {
      console.error("Error creating transaction:", error);
      res.status(400).json({ message: "Failed to create transaction" });
    }
  });

  app.put('/api/transactions/:id', requireRole(['admin']), async (req, res) => {
    try {
      const transactionData = insertTransactionSchema.partial().parse(req.body);
      const transaction = await storage.updateTransaction(req.params.id, transactionData);
      res.json(transaction);
    } catch (error) {
      console.error("Error updating transaction:", error);
      res.status(400).json({ message: "Failed to update transaction" });
    }
  });

  app.delete('/api/transactions/:id', requireRole(['admin']), async (req, res) => {
    try {
      await storage.deleteTransaction(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting transaction:", error);
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Reports routes (Admin only)
  app.get('/api/reports/payment-methods', requireRole(['admin']), async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      const paymentMethodStats = transactions
        .filter(t => t.paymentMethod)
        .reduce((acc: any, t) => {
          const method = t.paymentMethod || 'cash';
          if (!acc[method]) {
            acc[method] = { method, count: 0, total: 0 };
          }
          acc[method].count++;
          // Add positive amounts for income, negative amounts for expenses
          const amount = Number(t.amount);
          acc[method].total += t.type === 'expense' ? -amount : amount;
          return acc;
        }, {});

      res.json(Object.values(paymentMethodStats));
    } catch (error) {
      console.error('Failed to generate payment method report:', error);
      res.status(500).json({ message: 'Failed to generate payment method report' });
    }
  });

  app.get('/api/reports/payment-methods/:startDate/:endDate', requireRole(['admin']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const transactions = await storage.getTransactionsByDateRange(startDate, endDate);
      const paymentMethodStats = transactions
        .filter(t => t.paymentMethod && t.type === 'income')
        .reduce((acc: any, t) => {
          const method = t.paymentMethod || 'cash';
          if (!acc[method]) {
            acc[method] = { method, count: 0, total: 0 };
          }
          acc[method].count++;
          acc[method].total += Number(t.amount);
          return acc;
        }, {});

      res.json(Object.values(paymentMethodStats));
    } catch (error) {
      console.error('Failed to generate payment method report by date range:', error);
      res.status(500).json({ message: 'Failed to generate payment method report' });
    }
  });

  app.get('/api/reports/staff-performance', requireRole(['admin']), async (req, res) => {
    try {
      const billedAppointments = await storage.getBilledAppointments();
      
      const staffStats = billedAppointments.reduce((acc: any, apt) => {
        const staffId = apt.staffId;
        const staffName = `${apt.staff.firstName} ${apt.staff.lastName}`;
        
        if (!acc[staffId]) {
          acc[staffId] = {
            staffId,
            staffName,
            totalAppointments: 0,
            totalRevenue: 0,
            services: {}
          };
        }
        
        acc[staffId].totalAppointments++;
        acc[staffId].totalRevenue += Number(apt.price);
        
        // Track services performed
        const serviceName = apt.service.name;
        if (!acc[staffId].services[serviceName]) {
          acc[staffId].services[serviceName] = 0;
        }
        acc[staffId].services[serviceName]++;
        
        return acc;
      }, {});

      res.json(Object.values(staffStats));
    } catch (error) {
      console.error('Failed to generate staff performance report:', error);
      res.status(500).json({ message: 'Failed to generate staff performance report' });
    }
  });

  app.get('/api/reports/staff-performance/:startDate/:endDate', requireRole(['admin']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const billedAppointments = await storage.getBilledAppointmentsByDateRange(startDate, endDate);
      
      const staffStats = billedAppointments.reduce((acc: any, apt) => {
        const staffId = apt.staffId;
        const staffName = `${apt.staff.firstName} ${apt.staff.lastName}`;
        
        if (!acc[staffId]) {
          acc[staffId] = {
            staffId,
            staffName,
            totalAppointments: 0,
            totalRevenue: 0,
            services: {}
          };
        }
        
        acc[staffId].totalAppointments++;
        acc[staffId].totalRevenue += Number(apt.price);
        
        // Track services performed
        const serviceName = apt.service.name;
        if (!acc[staffId].services[serviceName]) {
          acc[staffId].services[serviceName] = 0;
        }
        acc[staffId].services[serviceName]++;
        
        // Determine top service
        const servicesArray = Object.entries(acc[staffId].services).sort(([,a], [,b]) => (b as number) - (a as number));
        acc[staffId].topService = servicesArray[0] ? servicesArray[0][0] : null;
        
        return acc;
      }, {});

      res.json(Object.values(staffStats));
    } catch (error) {
      console.error('Failed to generate staff performance report by date range:', error);
      res.status(500).json({ message: 'Failed to generate staff performance report' });
    }
  });

  app.get('/api/reports/daily-billing', requireRole(['admin']), async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      const dailyStats = transactions
        .filter(t => t.type === 'income')
        .reduce((acc: any, t) => {
          const date = t.transactionDate;
          if (!acc[date]) {
            acc[date] = {
              date,
              totalRevenue: 0,
              transactionCount: 0,
              paymentMethods: {}
            };
          }
          
          acc[date].totalRevenue += Number(t.amount);
          acc[date].transactionCount++;
          
          const method = t.paymentMethod || 'cash';
          if (!acc[date].paymentMethods[method]) {
            acc[date].paymentMethods[method] = 0;
          }
          acc[date].paymentMethods[method] += Number(t.amount);
          
          return acc;
        }, {});

      // Sort by date descending
      const sortedStats = Object.values(dailyStats).sort((a: any, b: any) => 
        b.date.localeCompare(a.date)
      );

      res.json(sortedStats);
    } catch (error) {
      console.error('Failed to generate daily billing report:', error);
      res.status(500).json({ message: 'Failed to generate daily billing report' });
    }
  });

  app.get('/api/reports/daily-billing/:startDate/:endDate', requireRole(['admin']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const transactions = await storage.getTransactionsByDateRange(startDate, endDate);
      const dailyStats = transactions
        .filter(t => t.type === 'income')
        .reduce((acc: any, t) => {
          const date = t.transactionDate;
          if (!acc[date]) {
            acc[date] = {
              date,
              totalRevenue: 0,
              transactionCount: 0,
              paymentMethods: {}
            };
          }
          
          acc[date].totalRevenue += Number(t.amount);
          acc[date].transactionCount++;
          
          const method = t.paymentMethod || 'cash';
          if (!acc[date].paymentMethods[method]) {
            acc[date].paymentMethods[method] = 0;
          }
          acc[date].paymentMethods[method] += Number(t.amount);
          
          return acc;
        }, {});

      // Sort by date descending
      const sortedStats = Object.values(dailyStats).sort((a: any, b: any) => 
        b.date.localeCompare(a.date)
      );

      res.json(sortedStats);
    } catch (error) {
      console.error('Failed to generate daily billing report by date range:', error);
      res.status(500).json({ message: 'Failed to generate daily billing report' });
    }
  });

  // Comprehensive billing report endpoint
  app.get('/api/reports/comprehensive-billing/:startDate/:endDate', requireRole(['admin']), async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      
      // Get all data sources for comprehensive billing report
      const [
        billedAppointments,
        transactions,
        customers,
        staff,
        services
      ] = await Promise.all([
        storage.getBilledAppointmentsByDateRange(startDate, endDate),
        storage.getTransactionsByDateRange(startDate, endDate),
        storage.getCustomers(),
        storage.getStaff(),
        storage.getServices()
      ]);

      // Calculate comprehensive billing summary
      const summary = {
        totalRevenue: transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0),
        totalExpenses: transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0),
        netProfit: 0,
        totalBilledAppointments: billedAppointments.length,
        totalTransactions: transactions.length,
        averageBillValue: 0,
        periodStartDate: startDate,
        periodEndDate: endDate
      };
      
      summary.netProfit = summary.totalRevenue - summary.totalExpenses;
      summary.averageBillValue = billedAppointments.length > 0 ? 
        billedAppointments.reduce((sum, apt) => sum + Number(apt.price), 0) / billedAppointments.length : 0;

      // Payment method breakdown
      const paymentBreakdown = transactions
        .filter(t => t.type === 'income')
        .reduce((acc: any, t) => {
          const method = t.paymentMethod || 'cash';
          if (!acc[method]) {
            acc[method] = { method, count: 0, total: 0 };
          }
          acc[method].count++;
          acc[method].total += Number(t.amount);
          return acc;
        }, {});

      // Customer billing analysis
      const customerBilling = billedAppointments.reduce((acc: any, apt) => {
        const customerId = apt.customerId;
        const customerName = `${apt.customer.firstName} ${apt.customer.lastName}`;
        
        if (!acc[customerId]) {
          acc[customerId] = {
            customerId,
            customerName,
            totalBilled: 0,
            appointmentCount: 0,
            averageSpend: 0,
            services: new Set()
          };
        }
        
        acc[customerId].totalBilled += Number(apt.price);
        acc[customerId].appointmentCount++;
        acc[customerId].services.add(apt.service.name);
        
        return acc;
      }, {});

      // Convert services Set to Array and calculate average spend
      Object.values(customerBilling).forEach((customer: any) => {
        customer.services = Array.from(customer.services);
        customer.averageSpend = customer.totalBilled / customer.appointmentCount;
      });

      // Staff performance
      const staffPerformance = billedAppointments.reduce((acc: any, apt) => {
        const staffId = apt.staffId;
        const staffName = `${apt.staff.firstName} ${apt.staff.lastName}`;
        
        if (!acc[staffId]) {
          acc[staffId] = {
            staffId,
            staffName,
            totalRevenue: 0,
            appointmentCount: 0,
            averagePerAppointment: 0,
            services: {}
          };
        }
        
        acc[staffId].totalRevenue += Number(apt.price);
        acc[staffId].appointmentCount++;
        
        const serviceName = apt.service.name;
        if (!acc[staffId].services[serviceName]) {
          acc[staffId].services[serviceName] = 0;
        }
        acc[staffId].services[serviceName]++;
        
        return acc;
      }, {});

      // Calculate average per appointment
      Object.values(staffPerformance).forEach((staff: any) => {
        staff.averagePerAppointment = staff.totalRevenue / staff.appointmentCount;
      });

      // Service analysis
      const serviceAnalysis = billedAppointments.reduce((acc: any, apt) => {
        const serviceId = apt.serviceId;
        const serviceName = apt.service.name;
        
        if (!acc[serviceId]) {
          acc[serviceId] = {
            serviceId,
            serviceName,
            totalRevenue: 0,
            bookingCount: 0,
            averagePrice: 0
          };
        }
        
        acc[serviceId].totalRevenue += Number(apt.price);
        acc[serviceId].bookingCount++;
        
        return acc;
      }, {});

      // Calculate average price per service
      Object.values(serviceAnalysis).forEach((service: any) => {
        service.averagePrice = service.totalRevenue / service.bookingCount;
      });

      // Daily breakdown
      const dailyBreakdown = transactions
        .filter(t => t.type === 'income')
        .reduce((acc: any, t) => {
          const date = t.transactionDate;
          if (!acc[date]) {
            acc[date] = {
              date,
              totalRevenue: 0,
              transactionCount: 0,
              appointmentCount: 0,
              paymentMethods: {}
            };
          }
          
          acc[date].totalRevenue += Number(t.amount);
          acc[date].transactionCount++;
          
          const method = t.paymentMethod || 'cash';
          if (!acc[date].paymentMethods[method]) {
            acc[date].paymentMethods[method] = 0;
          }
          acc[date].paymentMethods[method] += Number(t.amount);
          
          return acc;
        }, {});

      // Add appointment counts to daily breakdown
      billedAppointments.forEach(apt => {
        const date = apt.appointmentDate;
        if (dailyBreakdown[date]) {
          dailyBreakdown[date].appointmentCount++;
        }
      });

      res.json({
        summary,
        paymentBreakdown: Object.values(paymentBreakdown),
        customerBilling: Object.values(customerBilling).sort((a: any, b: any) => b.totalBilled - a.totalBilled),
        staffPerformance: Object.values(staffPerformance).sort((a: any, b: any) => b.totalRevenue - a.totalRevenue),
        serviceAnalysis: Object.values(serviceAnalysis).sort((a: any, b: any) => b.totalRevenue - a.totalRevenue),
        dailyBreakdown: Object.values(dailyBreakdown).sort((a: any, b: any) => b.date.localeCompare(a.date)),
        detailedTransactions: transactions.sort((a, b) => b.transactionDate.localeCompare(a.transactionDate)),
        detailedAppointments: billedAppointments
      });
    } catch (error) {
      console.error('Failed to generate comprehensive billing report:', error);
      res.status(500).json({ message: 'Failed to generate comprehensive billing report' });
    }
  });

  // Vendor routes (Admin only)
  app.get('/api/vendors', requireRole(['admin']), async (req, res) => {
    try {
      const vendors = await storage.getVendors();
      res.json(vendors);
    } catch (error) {
      console.error("Error fetching vendors:", error);
      res.status(500).json({ message: "Failed to fetch vendors" });
    }
  });

  app.get('/api/vendors/:id', requireRole(['admin']), async (req, res) => {
    try {
      const vendor = await storage.getVendor(req.params.id);
      if (!vendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      res.json(vendor);
    } catch (error) {
      console.error("Error fetching vendor:", error);
      res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.post('/api/vendors', requireRole(['admin']), async (req, res) => {
    try {
      const { insertVendorSchema } = await import('@shared/schema');
      const vendorData = insertVendorSchema.parse(req.body);
      const vendor = await storage.createVendor(vendorData);
      res.status(201).json(vendor);
    } catch (error) {
      console.error("Error creating vendor:", error);
      res.status(400).json({ message: "Failed to create vendor" });
    }
  });

  app.put('/api/vendors/:id', requireRole(['admin']), async (req, res) => {
    try {
      const { insertVendorSchema } = await import('@shared/schema');
      const vendorData = insertVendorSchema.partial().parse(req.body);
      const vendor = await storage.updateVendor(req.params.id, vendorData);
      res.json(vendor);
    } catch (error) {
      console.error("Error updating vendor:", error);
      res.status(400).json({ message: "Failed to update vendor" });
    }
  });

  app.delete('/api/vendors/:id', requireRole(['admin']), async (req, res) => {
    try {
      await storage.deleteVendor(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting vendor:", error);
      res.status(500).json({ message: "Failed to delete vendor" });
    }
  });

  // Inventory routes (Admin only)
  app.get('/api/inventory', requireRole(['admin']), async (req, res) => {
    try {
      const items = await storage.getInventoryItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching inventory items:", error);
      res.status(500).json({ message: "Failed to fetch inventory items" });
    }
  });

  app.get('/api/inventory/low-stock', requireRole(['admin']), async (req, res) => {
    try {
      const items = await storage.getLowStockItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching low stock items:", error);
      res.status(500).json({ message: "Failed to fetch low stock items" });
    }
  });

  app.get('/api/inventory/:id', requireRole(['admin']), async (req, res) => {
    try {
      const item = await storage.getInventoryItem(req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }
      res.json(item);
    } catch (error) {
      console.error("Error fetching inventory item:", error);
      res.status(500).json({ message: "Failed to fetch inventory item" });
    }
  });

  app.post('/api/inventory', requireRole(['admin']), async (req, res) => {
    try {
      const { insertInventoryItemSchema } = await import('@shared/schema');
      const itemData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(itemData);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating inventory item:", error);
      res.status(400).json({ message: "Failed to create inventory item" });
    }
  });

  app.put('/api/inventory/:id', requireRole(['admin']), async (req, res) => {
    try {
      const { insertInventoryItemSchema } = await import('@shared/schema');
      const itemData = insertInventoryItemSchema.partial().parse(req.body);
      const item = await storage.updateInventoryItem(req.params.id, itemData);
      res.json(item);
    } catch (error) {
      console.error("Error updating inventory item:", error);
      res.status(400).json({ message: "Failed to update inventory item" });
    }
  });

  app.delete('/api/inventory/:id', requireRole(['admin']), async (req, res) => {
    try {
      await storage.deleteInventoryItem(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting inventory item:", error);
      res.status(500).json({ message: "Failed to delete inventory item" });
    }
  });

  // Vendor invoice routes (Admin only)
  app.get('/api/vendor-invoices', requireRole(['admin']), async (req, res) => {
    try {
      const invoices = await storage.getVendorInvoices();
      res.json(invoices);
    } catch (error) {
      console.error("Error fetching vendor invoices:", error);
      res.status(500).json({ message: "Failed to fetch vendor invoices" });
    }
  });

  app.get('/api/vendor-invoices/unpaid', requireRole(['admin']), async (req, res) => {
    try {
      const invoices = await storage.getVendorInvoices();
      const unpaidInvoices = invoices.filter(invoice => 
        invoice.status === 'pending' || 
        (invoice.status !== 'paid' && parseFloat(invoice.paidAmount || "0") < parseFloat(invoice.totalAmount))
      );
      res.json(unpaidInvoices);
    } catch (error) {
      console.error("Error fetching unpaid vendor invoices:", error);
      res.status(500).json({ message: "Failed to fetch unpaid vendor invoices" });
    }
  });

  app.get('/api/vendor-invoices/:id', requireRole(['admin']), async (req, res) => {
    try {
      const invoice = await storage.getVendorInvoice(req.params.id);
      if (!invoice) {
        return res.status(404).json({ message: "Vendor invoice not found" });
      }
      res.json(invoice);
    } catch (error) {
      console.error("Error fetching vendor invoice:", error);
      res.status(500).json({ message: "Failed to fetch vendor invoice" });
    }
  });

  app.post('/api/vendor-invoices', requireRole(['admin']), async (req, res) => {
    try {
      const { insertVendorInvoiceSchema, insertVendorInvoiceItemSchema } = await import('@shared/schema');
      const { invoice, items } = req.body;
      
      const invoiceData = insertVendorInvoiceSchema.parse(invoice);
      const itemsData = items.map((item: any) => insertVendorInvoiceItemSchema.parse(item));
      
      const createdInvoice = await storage.createVendorInvoice(invoiceData, itemsData);
      res.status(201).json(createdInvoice);
    } catch (error) {
      console.error("Error creating vendor invoice:", error);
      res.status(400).json({ message: "Failed to create vendor invoice" });
    }
  });

  app.put('/api/vendor-invoices/:id', requireRole(['admin']), async (req, res) => {
    try {
      const { insertVendorInvoiceSchema, insertVendorInvoiceItemSchema } = await import('@shared/schema');
      const { invoice, items } = req.body;
      
      const invoiceData = insertVendorInvoiceSchema.parse(invoice);
      const itemsData = items ? items.map((item: any) => insertVendorInvoiceItemSchema.parse(item)) : [];
      
      const updatedInvoice = await storage.updateVendorInvoiceWithItems(req.params.id, invoiceData, itemsData);
      res.json(updatedInvoice);
    } catch (error) {
      console.error("Error updating vendor invoice:", error);
      res.status(400).json({ message: "Failed to update vendor invoice" });
    }
  });

  app.put('/api/vendor-invoices/:id/status', requireRole(['admin']), async (req, res) => {
    try {
      const { status, paidAmount } = req.body;
      const invoice = await storage.updateVendorInvoiceStatus(req.params.id, status, paidAmount);
      res.json(invoice);
    } catch (error) {
      console.error("Error updating vendor invoice status:", error);
      res.status(400).json({ message: "Failed to update vendor invoice status" });
    }
  });

  app.delete('/api/vendor-invoices/:id', requireRole(['admin']), async (req, res) => {
    try {
      await storage.deleteVendorInvoice(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting vendor invoice:", error);
      res.status(500).json({ message: "Failed to delete vendor invoice" });
    }
  });

  app.post('/api/vendor-invoices/:id/pay', requireRole(['admin']), async (req, res) => {
    try {
      // Validate request body using schema
      const validationResult = vendorPaymentSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid payment data", 
          errors: validationResult.error.issues 
        });
      }
      
      const { paymentAmount, paymentMethod, notes } = validationResult.data;
      const invoiceId = req.params.id;
      
      // Get the invoice to check the total amount
      const invoice = await storage.getVendorInvoice(invoiceId);
      if (!invoice) {
        return res.status(404).json({ message: "Vendor invoice not found" });
      }
      
      const payAmount = paymentAmount || parseFloat(invoice.totalAmount);
      const totalPaid = parseFloat(invoice.paidAmount || "0") + payAmount;
      
      // Update invoice status
      const status = totalPaid >= parseFloat(invoice.totalAmount) ? 'paid' : 'pending';
      await storage.updateVendorInvoiceStatus(invoiceId, status, totalPaid.toString());
      
      // Create an expense transaction
      await storage.createTransaction({
        type: 'expense',
        amount: payAmount.toString(),
        description: notes || `Payment for invoice ${invoice.invoiceNumber} - ${invoice.vendor?.name}`,
        category: 'supplies',
        transactionDate: new Date().toISOString().split('T')[0],
        paymentMethod: paymentMethod,
      });
      
      res.json({ message: "Payment recorded successfully" });
    } catch (error) {
      console.error("Error processing vendor invoice payment:", error);
      res.status(500).json({ message: "Failed to process payment" });
    }
  });

  // Inventory consumption routes
  app.get('/api/inventory-consumptions', isAuthenticated, async (req, res) => {
    try {
      const consumptions = await storage.getInventoryConsumptions();
      res.json(consumptions);
    } catch (error) {
      console.error("Error fetching inventory consumptions:", error);
      res.status(500).json({ message: "Failed to fetch inventory consumptions" });
    }
  });

  app.get('/api/inventory-consumptions/:id', isAuthenticated, async (req, res) => {
    try {
      const consumption = await storage.getInventoryConsumption(req.params.id);
      if (!consumption) {
        return res.status(404).json({ message: "Inventory consumption not found" });
      }
      res.json(consumption);
    } catch (error) {
      console.error("Error fetching inventory consumption:", error);
      res.status(500).json({ message: "Failed to fetch inventory consumption" });
    }
  });

  app.post('/api/inventory-consumptions', isAuthenticated, async (req, res) => {
    try {
      const consumption = await storage.createInventoryConsumption(req.body);
      res.status(201).json(consumption);
    } catch (error) {
      console.error("Error creating inventory consumption:", error);
      if (error instanceof Error && error.message.includes("Insufficient stock")) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to create inventory consumption" });
      }
    }
  });

  app.get('/api/inventory/:itemId/consumptions', isAuthenticated, async (req, res) => {
    try {
      const consumptions = await storage.getConsumptionsByItem(req.params.itemId);
      res.json(consumptions);
    } catch (error) {
      console.error("Error fetching consumptions by item:", error);
      res.status(500).json({ message: "Failed to fetch consumptions by item" });
    }
  });

  app.get('/api/inventory-consumptions/date-range/:startDate/:endDate', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.params;
      const consumptions = await storage.getConsumptionsByDateRange(startDate, endDate);
      res.json(consumptions);
    } catch (error) {
      console.error("Error fetching consumptions by date range:", error);
      res.status(500).json({ message: "Failed to fetch consumptions by date range" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
