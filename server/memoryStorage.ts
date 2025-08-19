import { writeFileSync, readFileSync, existsSync } from "fs";
import { nanoid } from "nanoid";
import {
  type User,
  type UpsertUser,
  type Customer,
  type InsertCustomer,
  type Staff,
  type InsertStaff,
  type Service,
  type InsertService,
  type Appointment,
  type InsertAppointment,
  type AppointmentWithRelations,
  type Transaction,
  type InsertTransaction,
  type Vendor,
  type InsertVendor,
  type InventoryItem,
  type InsertInventoryItem,
  type VendorInvoice,
  type InsertVendorInvoice,
  type VendorInvoiceItem,
  type InsertVendorInvoiceItem,
  type VendorInvoiceWithRelations,
  type InventoryConsumption,
  type InsertInventoryConsumption,
} from "@shared/schema";
import type { IStorage } from "./storage";

interface DatabaseData {
  users: User[];
  customers: Customer[];
  staff: Staff[];
  services: Service[];
  appointments: Appointment[];
  transactions: Transaction[];
  vendors: Vendor[];
  inventoryItems: InventoryItem[];
  vendorInvoices: VendorInvoice[];
  vendorInvoiceItems: VendorInvoiceItem[];
  inventoryConsumptions: InventoryConsumption[];
}

const DB_FILE = "data.json";

export class MemoryStorage implements IStorage {
  private data: DatabaseData = this.getDefaultData();

  constructor() {
    this.loadData();
    this.migrateBillingNumbers();
  }

  private migrateBillingNumbers(): void {
    // Add billing numbers to existing billed appointments that don't have them
    let needsSave = false;
    this.data.appointments.forEach((appointment, index) => {
      if (appointment.isBilled && !appointment.billingNumber) {
        this.data.appointments[index] = {
          ...appointment,
          billingNumber: this.generateBillingNumber()
        };
        needsSave = true;
      }
    });
    
    if (needsSave) {
      this.saveData();
    }
  }

  private loadData() {
    if (existsSync(DB_FILE)) {
      try {
        const fileData = readFileSync(DB_FILE, "utf-8");
        const loadedData = JSON.parse(fileData);
        
        // Ensure all required arrays exist for compatibility
        this.data = {
          ...this.getDefaultData(),
          ...loadedData,
        };
      } catch (error) {
        console.error("Error loading data file, creating new one:", error);
        this.data = this.getDefaultData();
      }
    } else {
      this.data = this.getDefaultData();
    }
  }

  private saveData() {
    try {
      writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error("Error saving data:", error);
    }
  }

  private getDefaultData(): DatabaseData {
    return {
      users: [],
      customers: [],
      staff: [],
      services: [],
      appointments: [],
      transactions: [],
      vendors: [],
      inventoryItems: [],
      vendorInvoices: [],
      vendorInvoiceItems: [],
      inventoryConsumptions: [],
    };
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.data.users.find(user => user.id === id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingIndex = this.data.users.findIndex(user => user.id === userData.id);
    const now = new Date();
    
    if (existingIndex >= 0) {
      const updatedUser = {
        ...this.data.users[existingIndex],
        ...userData,
        updatedAt: now,
      };
      this.data.users[existingIndex] = updatedUser;
      this.saveData();
      return updatedUser;
    } else {
      const newUser: User = {
        id: userData.id || nanoid(),
        email: userData.email || null,
        firstName: userData.firstName || null,
        lastName: userData.lastName || null,
        profileImageUrl: userData.profileImageUrl || null,
        role: userData.role || 'staff',
        createdAt: now,
        updatedAt: now,
      };
      this.data.users.push(newUser);
      this.saveData();
      return newUser;
    }
  }

  // Helper methods for contact validation
  private isPhoneInUse(phone: string | null, excludeId?: string): boolean {
    if (!phone) return false;
    
    // Check customers
    const phoneInCustomers = this.data.customers.some(customer => 
      customer.phone === phone && customer.id !== excludeId
    );
    
    // Check staff
    const phoneInStaff = this.data.staff.some(staff => 
      staff.phone === phone && staff.id !== excludeId
    );
    
    return phoneInCustomers || phoneInStaff;
  }

  private isEmailInUse(email: string | null, excludeId?: string): boolean {
    if (!email) return false;
    
    // Check customers
    const emailInCustomers = this.data.customers.some(customer => 
      customer.email === email && customer.id !== excludeId
    );
    
    // Check staff
    const emailInStaff = this.data.staff.some(staff => 
      staff.email === email && staff.id !== excludeId
    );
    
    return emailInCustomers || emailInStaff;
  }

  // Customer operations
  async getCustomers(): Promise<Customer[]> {
    return [...this.data.customers].sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    return this.data.customers.find(customer => customer.id === id);
  }

  async createCustomer(customerData: InsertCustomer): Promise<Customer> {
    // Validate unique contact information
    if (customerData.phone && this.isPhoneInUse(customerData.phone)) {
      throw new Error("Phone number is already in use");
    }
    
    if (customerData.email && this.isEmailInUse(customerData.email)) {
      throw new Error("Email address is already in use");
    }
    
    const now = new Date();
    const newCustomer: Customer = {
      id: nanoid(),
      firstName: customerData.firstName,
      lastName: customerData.lastName,
      email: customerData.email || null,
      phone: customerData.phone || null,
      preferences: customerData.preferences || null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.customers.push(newCustomer);
    this.saveData();
    return newCustomer;
  }

  async updateCustomer(id: string, customerData: Partial<InsertCustomer>): Promise<Customer> {
    const index = this.data.customers.findIndex(customer => customer.id === id);
    if (index === -1) {
      throw new Error("Customer not found");
    }
    
    // Validate unique contact information (excluding current customer)
    if (customerData.phone && this.isPhoneInUse(customerData.phone, id)) {
      throw new Error("Phone number is already in use");
    }
    
    if (customerData.email && this.isEmailInUse(customerData.email, id)) {
      throw new Error("Email address is already in use");
    }
    
    const updatedCustomer = {
      ...this.data.customers[index],
      ...customerData,
      updatedAt: new Date(),
    };
    this.data.customers[index] = updatedCustomer;
    this.saveData();
    return updatedCustomer;
  }

  async deleteCustomer(id: string): Promise<void> {
    this.data.customers = this.data.customers.filter(customer => customer.id !== id);
    this.saveData();
  }

  // Staff operations
  async getStaff(): Promise<Staff[]> {
    return this.data.staff
      .sort((a, b) => a.firstName.localeCompare(b.firstName));
  }

  async getStaffMember(id: string): Promise<Staff | undefined> {
    return this.data.staff.find(staffMember => staffMember.id === id);
  }

  async createStaff(staffData: InsertStaff): Promise<Staff> {
    // Validate unique contact information
    if (staffData.phone && this.isPhoneInUse(staffData.phone)) {
      throw new Error("Phone number is already in use");
    }
    
    if (staffData.email && this.isEmailInUse(staffData.email)) {
      throw new Error("Email address is already in use");
    }
    
    const now = new Date();
    const newStaff: Staff = {
      id: nanoid(),
      firstName: staffData.firstName,
      lastName: staffData.lastName,
      email: staffData.email || null,
      phone: staffData.phone || null,
      role: staffData.role,
      salary: staffData.salary || null,
      isActive: staffData.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.data.staff.push(newStaff);
    this.saveData();
    return newStaff;
  }

  async updateStaff(id: string, staffData: Partial<InsertStaff>): Promise<Staff> {
    const index = this.data.staff.findIndex(staffMember => staffMember.id === id);
    if (index === -1) {
      throw new Error("Staff member not found");
    }
    
    // Validate unique contact information (excluding current staff member)
    if (staffData.phone && this.isPhoneInUse(staffData.phone, id)) {
      throw new Error("Phone number is already in use");
    }
    
    if (staffData.email && this.isEmailInUse(staffData.email, id)) {
      throw new Error("Email address is already in use");
    }
    
    const updatedStaff = {
      ...this.data.staff[index],
      ...staffData,
      updatedAt: new Date(),
    };
    this.data.staff[index] = updatedStaff;
    this.saveData();
    return updatedStaff;
  }

  async deleteStaff(id: string): Promise<void> {
    const index = this.data.staff.findIndex(staffMember => staffMember.id === id);
    if (index !== -1) {
      this.data.staff[index].isActive = false;
      this.saveData();
    }
  }

  // Service operations
  async getServices(): Promise<Service[]> {
    return this.data.services
      .filter(service => service.isActive !== false)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getService(id: string): Promise<Service | undefined> {
    return this.data.services.find(service => service.id === id);
  }

  async createService(serviceData: InsertService): Promise<Service> {
    const now = new Date();
    const newService: Service = {
      id: nanoid(),
      name: serviceData.name,
      description: serviceData.description || null,
      price: serviceData.price,
      duration: serviceData.duration,
      isActive: serviceData.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.data.services.push(newService);
    this.saveData();
    return newService;
  }

  async updateService(id: string, serviceData: Partial<InsertService>): Promise<Service> {
    const index = this.data.services.findIndex(service => service.id === id);
    if (index === -1) {
      throw new Error("Service not found");
    }
    
    const updatedService = {
      ...this.data.services[index],
      ...serviceData,
      updatedAt: new Date(),
    };
    this.data.services[index] = updatedService;
    this.saveData();
    return updatedService;
  }

  async deleteService(id: string): Promise<void> {
    const index = this.data.services.findIndex(service => service.id === id);
    if (index !== -1) {
      this.data.services[index].isActive = false;
      this.saveData();
    }
  }

  // Appointment operations - only return non-billed appointments
  async getAppointments(): Promise<AppointmentWithRelations[]> {
    return this.data.appointments
      .filter(appointment => !appointment.isBilled) // Filter out billed appointments
      .map(appointment => {
        const customer = this.data.customers.find(c => c.id === appointment.customerId);
        const staff = this.data.staff.find(s => s.id === appointment.staffId);
        const service = this.data.services.find(s => s.id === appointment.serviceId);
        
        return {
          ...appointment,
          customer: customer!,
          staff: staff!,
          service: service!,
        };
      })
      .filter(apt => apt.customer && apt.staff && apt.service)
      .sort((a, b) => {
        const dateCompare = b.appointmentDate.localeCompare(a.appointmentDate);
        if (dateCompare !== 0) return dateCompare;
        return b.appointmentTime.localeCompare(a.appointmentTime);
      });
  }

  async getAppointment(id: string): Promise<AppointmentWithRelations | undefined> {
    const appointment = this.data.appointments.find(apt => apt.id === id);
    if (!appointment) return undefined;
    
    const customer = this.data.customers.find(c => c.id === appointment.customerId);
    const staff = this.data.staff.find(s => s.id === appointment.staffId);
    const service = this.data.services.find(s => s.id === appointment.serviceId);
    
    if (!customer || !staff || !service) return undefined;
    
    return {
      ...appointment,
      customer,
      staff,
      service,
    };
  }

  async getAppointmentsByDate(date: string): Promise<AppointmentWithRelations[]> {
    return this.data.appointments
      .filter(appointment => appointment.appointmentDate === date && !appointment.isBilled) // Filter out billed appointments
      .map(appointment => {
        const customer = this.data.customers.find(c => c.id === appointment.customerId);
        const staff = this.data.staff.find(s => s.id === appointment.staffId);
        const service = this.data.services.find(s => s.id === appointment.serviceId);
        
        return {
          ...appointment,
          customer: customer!,
          staff: staff!,
          service: service!,
        };
      })
      .filter(apt => apt.customer && apt.staff && apt.service)
      .sort((a, b) => a.appointmentTime.localeCompare(b.appointmentTime));
  }

  async createAppointment(appointmentData: InsertAppointment): Promise<Appointment> {
    const now = new Date();
    const newAppointment: Appointment = {
      id: nanoid(),
      customerId: appointmentData.customerId,
      staffId: appointmentData.staffId,
      serviceId: appointmentData.serviceId,
      appointmentDate: appointmentData.appointmentDate,
      appointmentTime: appointmentData.appointmentTime,
      status: appointmentData.status || 'scheduled',
      notes: appointmentData.notes || null,
      price: appointmentData.price,
      isBilled: false,
      createdAt: now,
      updatedAt: now,
    };
    this.data.appointments.push(newAppointment);
    this.saveData();
    return newAppointment;
  }

  async updateAppointment(id: string, appointmentData: Partial<InsertAppointment>): Promise<Appointment> {
    const index = this.data.appointments.findIndex(appointment => appointment.id === id);
    if (index === -1) {
      throw new Error("Appointment not found");
    }
    
    const updatedAppointment = {
      ...this.data.appointments[index],
      ...appointmentData,
      updatedAt: new Date(),
    };
    this.data.appointments[index] = updatedAppointment;
    this.saveData();
    return updatedAppointment;
  }

  async deleteAppointment(id: string): Promise<void> {
    this.data.appointments = this.data.appointments.filter(appointment => appointment.id !== id);
    this.saveData();
  }

  async updateAppointmentStatus(id: string, status: string): Promise<Appointment> {
    const appointmentIndex = this.data.appointments.findIndex(a => a.id === id);
    if (appointmentIndex === -1) {
      throw new Error('Appointment not found');
    }
    
    const appointment = { ...this.data.appointments[appointmentIndex] };
    appointment.status = status as any;
    appointment.updatedAt = new Date();
    
    this.data.appointments[appointmentIndex] = appointment;
    await this.saveData();
    return appointment;
  }

  async markAppointmentAsBilled(id: string, billingNumber?: string): Promise<Appointment> {
    const appointmentIndex = this.data.appointments.findIndex(a => a.id === id);
    if (appointmentIndex === -1) {
      throw new Error('Appointment not found');
    }
    
    const appointment = { ...this.data.appointments[appointmentIndex] };
    appointment.isBilled = true;
    appointment.billingNumber = billingNumber || this.generateBillingNumber();
    appointment.updatedAt = new Date();
    
    this.data.appointments[appointmentIndex] = appointment;
    await this.saveData();
    return appointment;
  }

  private generateBillingNumber(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    
    // Count existing billing numbers for today
    const today = date.toISOString().split('T')[0];
    const todayBillings = this.data.appointments.filter(apt => 
      apt.isBilled && 
      apt.billingNumber &&
      apt.appointmentDate === today
    ).length;
    
    const sequence = (todayBillings + 1).toString().padStart(3, '0');
    return `BP${year}${month}${day}${sequence}`;
  }

  async getBilledAppointments(): Promise<AppointmentWithRelations[]> {
    return this.data.appointments
      .filter(appointment => appointment.isBilled) // Only return billed appointments
      .map(appointment => {
        const customer = this.data.customers.find(c => c.id === appointment.customerId);
        const staff = this.data.staff.find(s => s.id === appointment.staffId);
        const service = this.data.services.find(s => s.id === appointment.serviceId);
        
        return {
          ...appointment,
          customer: customer!,
          staff: staff!,
          service: service!,
        };
      })
      .filter(apt => apt.customer && apt.staff && apt.service)
      .sort((a, b) => {
        const dateCompare = b.appointmentDate.localeCompare(a.appointmentDate);
        if (dateCompare !== 0) return dateCompare;
        return b.appointmentTime.localeCompare(a.appointmentTime);
      });
  }

  async getBilledAppointmentsByDateRange(startDate: string, endDate: string): Promise<AppointmentWithRelations[]> {
    return this.data.appointments
      .filter(appointment => 
        appointment.isBilled && 
        appointment.appointmentDate >= startDate && 
        appointment.appointmentDate <= endDate
      )
      .map(appointment => {
        const customer = this.data.customers.find(c => c.id === appointment.customerId);
        const staff = this.data.staff.find(s => s.id === appointment.staffId);
        const service = this.data.services.find(s => s.id === appointment.serviceId);
        
        return {
          ...appointment,
          customer: customer!,
          staff: staff!,
          service: service!,
        };
      })
      .filter(apt => apt.customer && apt.staff && apt.service)
      .sort((a, b) => {
        const dateCompare = b.appointmentDate.localeCompare(a.appointmentDate);
        if (dateCompare !== 0) return dateCompare;
        return b.appointmentTime.localeCompare(a.appointmentTime);
      });
  }

  // Transaction operations
  async getTransactions(): Promise<Transaction[]> {
    return [...this.data.transactions].sort((a, b) => 
      b.transactionDate.localeCompare(a.transactionDate)
    );
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    return this.data.transactions.find(transaction => transaction.id === id);
  }

  async getTransactionsByDateRange(startDate: string, endDate: string): Promise<Transaction[]> {
    return this.data.transactions
      .filter(transaction => 
        transaction.transactionDate >= startDate && 
        transaction.transactionDate <= endDate
      )
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  }

  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const newTransaction: Transaction = {
      id: nanoid(),
      type: transactionData.type,
      amount: transactionData.amount,
      description: transactionData.description,
      category: transactionData.category || null,
      appointmentId: transactionData.appointmentId || null,
      transactionDate: transactionData.transactionDate,
      paymentMethod: transactionData.paymentMethod || 'cash',
      createdAt: new Date(),
    };
    this.data.transactions.push(newTransaction);
    this.saveData();
    return newTransaction;
  }

  async updateTransaction(id: string, transactionData: Partial<InsertTransaction>): Promise<Transaction> {
    const index = this.data.transactions.findIndex(transaction => transaction.id === id);
    if (index === -1) {
      throw new Error("Transaction not found");
    }
    
    const updatedTransaction = {
      ...this.data.transactions[index],
      ...transactionData,
    };
    this.data.transactions[index] = updatedTransaction;
    this.saveData();
    return updatedTransaction;
  }

  async deleteTransaction(id: string): Promise<void> {
    this.data.transactions = this.data.transactions.filter(transaction => transaction.id !== id);
    this.saveData();
  }

  // Analytics operations
  async getDashboardMetrics(): Promise<{
    todayRevenue: number;
    todayAppointments: number;
    newCustomersThisWeek: number;
    monthlyProfit: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

    const todayRevenue = this.data.transactions
      .filter(t => t.type === 'income' && t.transactionDate === today)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const todayAppointments = this.data.appointments
      .filter(a => a.appointmentDate === today).length;

    const newCustomersThisWeek = this.data.customers
      .filter(c => c.createdAt && new Date(c.createdAt).toISOString().split('T')[0] >= weekAgo).length;

    const monthlyIncome = this.data.transactions
      .filter(t => t.type === 'income' && t.transactionDate >= monthStart)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const monthlyExpenses = this.data.transactions
      .filter(t => t.type === 'expense' && t.transactionDate >= monthStart)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      todayRevenue,
      todayAppointments,
      newCustomersThisWeek,
      monthlyProfit: monthlyIncome - monthlyExpenses,
    };
  }

  async getCustomerFootfallMetrics(): Promise<{
    totalCustomers: number;
    returningCustomers: number;
    weeklyFootfall: number;
    customerRetentionRate: number;
  }> {
    const totalCustomers = this.data.customers.length;
    
    // Calculate weekly footfall (appointments in last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    
    const weeklyFootfall = this.data.appointments
      .filter(a => a.appointmentDate >= weekAgoStr).length;
    
    // Calculate returning customers (customers with more than 1 appointment)
    const customerAppointmentCounts = new Map<string, number>();
    this.data.appointments.forEach(appointment => {
      const count = customerAppointmentCounts.get(appointment.customerId) || 0;
      customerAppointmentCounts.set(appointment.customerId, count + 1);
    });
    
    const returningCustomers = Array.from(customerAppointmentCounts.values())
      .filter(count => count > 1).length;
    
    // Customer retention rate (returning customers / total customers)
    const customerRetentionRate = totalCustomers > 0 ? 
      Math.round((returningCustomers / totalCustomers) * 100) : 0;
    
    return {
      totalCustomers,
      returningCustomers,
      weeklyFootfall,
      customerRetentionRate,
    };
  }

  async getRevenueByDate(startDate: string, endDate: string): Promise<{ date: string; revenue: number }[]> {
    const revenueMap = new Map<string, number>();
    
    // Get all revenue data within the date range
    this.data.transactions
      .filter(t => 
        t.type === 'income' && 
        t.transactionDate >= startDate && 
        t.transactionDate <= endDate
      )
      .forEach(t => {
        const current = revenueMap.get(t.transactionDate) || 0;
        revenueMap.set(t.transactionDate, current + Number(t.amount));
      });

    // Generate complete date range with zero values for missing dates
    const result: { date: string; revenue: number }[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      result.push({
        date: dateStr,
        revenue: revenueMap.get(dateStr) || 0
      });
    }

    return result;
  }

  async getPopularServices(): Promise<{ serviceId: string; serviceName: string; bookings: number; revenue: number }[]> {
    const serviceStats = new Map<string, { name: string; bookings: number; revenue: number }>();
    
    this.data.appointments.forEach(appointment => {
      const service = this.data.services.find(s => s.id === appointment.serviceId);
      if (!service) return;
      
      const current = serviceStats.get(appointment.serviceId) || { 
        name: service.name, 
        bookings: 0, 
        revenue: 0 
      };
      
      serviceStats.set(appointment.serviceId, {
        name: service.name,
        bookings: current.bookings + 1,
        revenue: current.revenue + Number(appointment.price),
      });
    });

    return Array.from(serviceStats.entries())
      .map(([serviceId, stats]) => ({
        serviceId,
        serviceName: stats.name,
        bookings: stats.bookings,
        revenue: stats.revenue,
      }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);
  }

  async getRecentActivity(): Promise<any[]> {
    return this.data.appointments
      .filter(appointment => appointment.status === 'completed')
      .map(appointment => {
        const customer = this.data.customers.find(c => c.id === appointment.customerId);
        const service = this.data.services.find(s => s.id === appointment.serviceId);
        
        return {
          id: appointment.id,
          type: 'appointment',
          description: `${customer?.firstName} ${customer?.lastName} - ${service?.name}`,
          amount: Number(appointment.price),
          time: appointment.updatedAt || new Date(),
        };
      })
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 5);
  }

  // Vendor operations
  async getVendors(): Promise<Vendor[]> {
    return this.data.vendors.filter(vendor => vendor.isActive);
  }

  async getVendor(id: string): Promise<Vendor | undefined> {
    return this.data.vendors.find(vendor => vendor.id === id);
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const newVendor: Vendor = {
      id: nanoid(),
      name: vendor.name,
      contactPerson: vendor.contactPerson || null,
      email: vendor.email || null,
      phone: vendor.phone || null,
      address: vendor.address || null,
      taxId: vendor.taxId || null,
      isActive: vendor.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.data.vendors.push(newVendor);
    this.saveData();
    return newVendor;
  }

  async updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor> {
    const index = this.data.vendors.findIndex(v => v.id === id);
    if (index === -1) {
      throw new Error("Vendor not found");
    }

    this.data.vendors[index] = {
      ...this.data.vendors[index],
      ...vendor,
      updatedAt: new Date(),
    };

    this.saveData();
    return this.data.vendors[index];
  }

  async deleteVendor(id: string): Promise<void> {
    const index = this.data.vendors.findIndex(vendor => vendor.id === id);
    if (index === -1) {
      throw new Error("Vendor not found");
    }

    this.data.vendors[index].isActive = false;
    this.data.vendors[index].updatedAt = new Date();
    this.saveData();
  }

  // Inventory operations
  async getInventoryItems(): Promise<InventoryItem[]> {
    return this.data.inventoryItems.filter(item => item.isActive);
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    return this.data.inventoryItems.find(item => item.id === id);
  }

  async createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem> {
    const newItem: InventoryItem = {
      id: nanoid(),
      name: item.name,
      description: item.description || null,
      sku: item.sku || null,
      barcode: item.barcode || null,
      category: item.category || null,
      unit: item.unit || 'pieces',
      minStockLevel: item.minStockLevel ?? 0,
      currentStock: item.currentStock ?? 0,
      unitCost: item.unitCost || "0",
      sellingPrice: item.sellingPrice || null,
      isActive: item.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.data.inventoryItems.push(newItem);
    this.saveData();
    return newItem;
  }

  async updateInventoryItem(id: string, item: Partial<InsertInventoryItem>): Promise<InventoryItem> {
    const index = this.data.inventoryItems.findIndex(i => i.id === id);
    if (index === -1) {
      throw new Error("Inventory item not found");
    }

    this.data.inventoryItems[index] = {
      ...this.data.inventoryItems[index],
      ...item,
      updatedAt: new Date(),
    };

    this.saveData();
    return this.data.inventoryItems[index];
  }

  async deleteInventoryItem(id: string): Promise<void> {
    const index = this.data.inventoryItems.findIndex(item => item.id === id);
    if (index === -1) {
      throw new Error("Inventory item not found");
    }

    this.data.inventoryItems[index].isActive = false;
    this.data.inventoryItems[index].updatedAt = new Date();
    this.saveData();
  }

  async getLowStockItems(): Promise<InventoryItem[]> {
    return this.data.inventoryItems.filter(item => {
      const minStock = item.minStockLevel || 0;
      const currentStock = item.currentStock || 0;
      return item.isActive && currentStock <= minStock && minStock > 0;
    });
  }

  // Vendor invoice operations
  async getVendorInvoices(): Promise<VendorInvoiceWithRelations[]> {
    return this.data.vendorInvoices.map(invoice => {
      const vendor = this.data.vendors.find(v => v.id === invoice.vendorId);
      const items = this.data.vendorInvoiceItems
        .filter(item => item.invoiceId === invoice.id)
        .map(item => {
          const inventoryItem = item.inventoryItemId ? 
            this.data.inventoryItems.find(i => i.id === item.inventoryItemId) : 
            undefined;
          return { ...item, inventoryItem };
        });

      return {
        ...invoice,
        vendor: vendor!,
        items,
      };
    });
  }

  async getVendorInvoice(id: string): Promise<VendorInvoiceWithRelations | undefined> {
    const invoice = this.data.vendorInvoices.find(i => i.id === id);
    if (!invoice) return undefined;

    const vendor = this.data.vendors.find(v => v.id === invoice.vendorId);
    const items = this.data.vendorInvoiceItems
      .filter(item => item.invoiceId === invoice.id)
      .map(item => {
        const inventoryItem = item.inventoryItemId ? 
          this.data.inventoryItems.find(i => i.id === item.inventoryItemId) : 
          undefined;
        return { ...item, inventoryItem };
      });

    return {
      ...invoice,
      vendor: vendor!,
      items,
    };
  }

  async createVendorInvoice(invoice: InsertVendorInvoice, items: InsertVendorInvoiceItem[]): Promise<VendorInvoice> {
    const newInvoice: VendorInvoice = {
      id: nanoid(),
      invoiceNumber: invoice.invoiceNumber,
      vendorId: invoice.vendorId,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || null,
      subtotal: invoice.subtotal,
      taxAmount: invoice.taxAmount || "0",
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount || "0",
      status: invoice.status || 'pending',
      notes: invoice.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.data.vendorInvoices.push(newInvoice);

    // Add invoice items
    const newItems = items.map(item => ({
      id: nanoid(),
      invoiceId: newInvoice.id,
      inventoryItemId: item.inventoryItemId || null,
      itemName: item.itemName,
      description: item.description || null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      createdAt: new Date(),
    }));

    this.data.vendorInvoiceItems.push(...newItems);

    // Update inventory stock if items are linked to inventory, or create new inventory items for manual entries
    newItems.forEach(item => {
      if (item.inventoryItemId) {
        console.log(`Processing inventory item: ${item.inventoryItemId} with quantity: ${item.quantity}`);
        const inventoryIndex = this.data.inventoryItems.findIndex(i => i.id === item.inventoryItemId);
        if (inventoryIndex !== -1) {
          const currentStock = this.data.inventoryItems[inventoryIndex].currentStock || 0;
          const newStock = currentStock + item.quantity;
          console.log(`Updating inventory ${item.inventoryItemId}: ${currentStock} -> ${newStock}`);
          this.data.inventoryItems[inventoryIndex].currentStock = newStock;
          this.data.inventoryItems[inventoryIndex].unitCost = item.unitPrice;
          this.data.inventoryItems[inventoryIndex].updatedAt = new Date();
        } else {
          console.log(`Inventory item not found: ${item.inventoryItemId}`);
        }
      } else {
        // For manual entries, create a new inventory item
        console.log(`Creating new inventory item for manual entry: ${item.itemName}`);
        const newInventoryItem: InventoryItem = {
          id: nanoid(),
          name: item.itemName,
          description: item.description || null,
          sku: (item as any).sku || null,
          barcode: null,
          category: (item as any).category || null,
          unit: 'pieces',
          minStockLevel: 0,
          currentStock: item.quantity,
          unitCost: item.unitPrice,
          sellingPrice: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.data.inventoryItems.push(newInventoryItem);
        
        // Update the invoice item to link to the newly created inventory item
        const invoiceItemIndex = newItems.findIndex(i => i.itemName === item.itemName && !i.inventoryItemId);
        if (invoiceItemIndex !== -1) {
          newItems[invoiceItemIndex].inventoryItemId = newInventoryItem.id;
        }
        
        console.log(`Created new inventory item: ${newInventoryItem.id} with stock: ${item.quantity}`);
      }
    });

    this.saveData();
    return newInvoice;
  }

  async updateVendorInvoice(id: string, invoice: Partial<InsertVendorInvoice>): Promise<VendorInvoice> {
    const index = this.data.vendorInvoices.findIndex(i => i.id === id);
    if (index === -1) {
      throw new Error("Vendor invoice not found");
    }

    this.data.vendorInvoices[index] = {
      ...this.data.vendorInvoices[index],
      ...invoice,
      updatedAt: new Date(),
    };

    this.saveData();
    return this.data.vendorInvoices[index];
  }

  async updateVendorInvoiceWithItems(id: string, invoice: InsertVendorInvoice, items: InsertVendorInvoiceItem[]): Promise<VendorInvoice> {
    const invoiceIndex = this.data.vendorInvoices.findIndex(i => i.id === id);
    if (invoiceIndex === -1) {
      throw new Error("Vendor invoice not found");
    }

    // Update invoice
    this.data.vendorInvoices[invoiceIndex] = {
      ...this.data.vendorInvoices[invoiceIndex],
      ...invoice,
      updatedAt: new Date(),
    };

    // Remove existing invoice items
    this.data.vendorInvoiceItems = this.data.vendorInvoiceItems.filter(item => item.invoiceId !== id);

    // Add new invoice items
    const newItems = items.map(item => ({
      id: nanoid(),
      invoiceId: id,
      inventoryItemId: item.inventoryItemId || null,
      itemName: item.itemName,
      description: item.description || null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      createdAt: new Date(),
    }));

    this.data.vendorInvoiceItems.push(...newItems);

    // Update inventory stock if items are linked to inventory, or create new inventory items for manual entries
    newItems.forEach(item => {
      if (item.inventoryItemId) {
        console.log(`Processing inventory item: ${item.inventoryItemId} with quantity: ${item.quantity}`);
        const inventoryIndex = this.data.inventoryItems.findIndex(i => i.id === item.inventoryItemId);
        if (inventoryIndex !== -1) {
          const currentStock = this.data.inventoryItems[inventoryIndex].currentStock || 0;
          const newStock = currentStock + item.quantity;
          console.log(`Updating inventory ${item.inventoryItemId}: ${currentStock} -> ${newStock}`);
          this.data.inventoryItems[inventoryIndex].currentStock = newStock;
          this.data.inventoryItems[inventoryIndex].unitCost = item.unitPrice;
          this.data.inventoryItems[inventoryIndex].updatedAt = new Date();
        } else {
          console.log(`Inventory item not found: ${item.inventoryItemId}`);
        }
      } else {
        // For manual entries, create a new inventory item
        console.log(`Creating new inventory item for manual entry: ${item.itemName}`);
        const newInventoryItem: InventoryItem = {
          id: nanoid(),
          name: item.itemName,
          description: item.description || null,
          sku: (item as any).sku || null,
          barcode: null,
          category: (item as any).category || null,
          unit: 'pieces',
          minStockLevel: 0,
          currentStock: item.quantity,
          unitCost: item.unitPrice,
          sellingPrice: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.data.inventoryItems.push(newInventoryItem);
        
        // Update the invoice item to link to the newly created inventory item
        const invoiceItemIndex = newItems.findIndex(i => i.itemName === item.itemName && !i.inventoryItemId);
        if (invoiceItemIndex !== -1) {
          newItems[invoiceItemIndex].inventoryItemId = newInventoryItem.id;
        }
        
        console.log(`Created new inventory item: ${newInventoryItem.id} with stock: ${item.quantity}`);
      }
    });

    this.saveData();
    return this.data.vendorInvoices[invoiceIndex];
  }

  async deleteVendorInvoice(id: string): Promise<void> {
    const invoiceIndex = this.data.vendorInvoices.findIndex(invoice => invoice.id === id);
    if (invoiceIndex === -1) {
      throw new Error("Vendor invoice not found");
    }

    // Remove invoice items
    this.data.vendorInvoiceItems = this.data.vendorInvoiceItems.filter(item => item.invoiceId !== id);
    
    // Remove invoice
    this.data.vendorInvoices.splice(invoiceIndex, 1);
    this.saveData();
  }

  async updateVendorInvoiceStatus(id: string, status: string, paidAmount?: string): Promise<VendorInvoice> {
    const index = this.data.vendorInvoices.findIndex(i => i.id === id);
    if (index === -1) {
      throw new Error("Vendor invoice not found");
    }

    this.data.vendorInvoices[index] = {
      ...this.data.vendorInvoices[index],
      status,
      paidAmount: paidAmount || this.data.vendorInvoices[index].paidAmount,
      updatedAt: new Date(),
    };

    this.saveData();
    return this.data.vendorInvoices[index];
  }

  // Inventory consumption operations
  async getInventoryConsumptions(): Promise<InventoryConsumption[]> {
    return this.data.inventoryConsumptions
      .map(consumption => {
        const inventoryItem = this.data.inventoryItems.find(item => item.id === consumption.inventoryItemId);
        return {
          ...consumption,
          itemName: inventoryItem?.name || 'Unknown Item',
          unit: inventoryItem?.unit || 'units'
        };
      })
      .sort((a, b) => new Date(b.consumptionDate).getTime() - new Date(a.consumptionDate).getTime());
  }

  async getInventoryConsumption(id: string): Promise<InventoryConsumption | undefined> {
    return this.data.inventoryConsumptions.find(consumption => consumption.id === id);
  }

  async createInventoryConsumption(consumption: InsertInventoryConsumption): Promise<InventoryConsumption> {
    // Check if inventory item exists
    const inventoryItem = this.data.inventoryItems.find(item => item.id === consumption.inventoryItemId);
    if (!inventoryItem) {
      throw new Error("Inventory item not found");
    }

    // Check if there's enough stock
    if (inventoryItem.currentStock < consumption.quantity) {
      throw new Error(`Insufficient stock. Available: ${inventoryItem.currentStock}, Required: ${consumption.quantity}`);
    }

    const newConsumption: InventoryConsumption = {
      id: nanoid(),
      inventoryItemId: consumption.inventoryItemId,
      quantity: consumption.quantity,
      reason: consumption.reason,
      description: consumption.description || null,
      appointmentId: consumption.appointmentId || null,
      userId: consumption.userId || null,
      consumptionDate: consumption.consumptionDate || new Date(),
      createdAt: new Date(),
    };

    this.data.inventoryConsumptions.push(newConsumption);

    // Update inventory stock by reducing the consumed quantity
    const inventoryIndex = this.data.inventoryItems.findIndex(item => item.id === consumption.inventoryItemId);
    if (inventoryIndex !== -1) {
      const currentStock = this.data.inventoryItems[inventoryIndex].currentStock || 0;
      const newStock = currentStock - consumption.quantity;
      console.log(`Consuming from inventory ${consumption.inventoryItemId}: ${currentStock} -> ${newStock} (consumed: ${consumption.quantity})`);
      this.data.inventoryItems[inventoryIndex].currentStock = Math.max(0, newStock);
      this.data.inventoryItems[inventoryIndex].updatedAt = new Date();
    }

    this.saveData();
    return newConsumption;
  }

  async getConsumptionsByItem(inventoryItemId: string): Promise<InventoryConsumption[]> {
    return this.data.inventoryConsumptions
      .filter(consumption => consumption.inventoryItemId === inventoryItemId)
      .sort((a, b) => new Date(b.consumptionDate).getTime() - new Date(a.consumptionDate).getTime());
  }

  async getConsumptionsByDateRange(startDate: string, endDate: string): Promise<InventoryConsumption[]> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the full end date

    return this.data.inventoryConsumptions
      .filter(consumption => {
        const consumptionDate = new Date(consumption.consumptionDate);
        return consumptionDate >= start && consumptionDate <= end;
      })
      .sort((a, b) => new Date(b.consumptionDate).getTime() - new Date(a.consumptionDate).getTime());
  }
}