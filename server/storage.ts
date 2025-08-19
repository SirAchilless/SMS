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
import { MemoryStorage } from "./memoryStorage";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Customer operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer>;
  deleteCustomer(id: string): Promise<void>;

  // Staff operations
  getStaff(): Promise<Staff[]>;
  getStaffMember(id: string): Promise<Staff | undefined>;
  createStaff(staff: InsertStaff): Promise<Staff>;
  updateStaff(id: string, staff: Partial<InsertStaff>): Promise<Staff>;
  deleteStaff(id: string): Promise<void>;

  // Service operations
  getServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>): Promise<Service>;
  deleteService(id: string): Promise<void>;

  // Appointment operations
  getAppointments(): Promise<AppointmentWithRelations[]>;
  getAppointment(id: string): Promise<AppointmentWithRelations | undefined>;
  getAppointmentsByDate(date: string): Promise<AppointmentWithRelations[]>;
  getBilledAppointments(): Promise<AppointmentWithRelations[]>;
  getBilledAppointmentsByDateRange(startDate: string, endDate: string): Promise<AppointmentWithRelations[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;
  updateAppointmentStatus(id: string, status: string): Promise<Appointment>;
  markAppointmentAsBilled(id: string): Promise<Appointment>;

  // Transaction operations
  getTransactions(): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  getTransactionsByDateRange(startDate: string, endDate: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;

  // Vendor operations
  getVendors(): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor>;
  deleteVendor(id: string): Promise<void>;

  // Inventory operations
  getInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: string, item: Partial<InsertInventoryItem>): Promise<InventoryItem>;
  deleteInventoryItem(id: string): Promise<void>;
  getLowStockItems(): Promise<InventoryItem[]>;

  // Vendor invoice operations
  getVendorInvoices(): Promise<VendorInvoiceWithRelations[]>;
  getVendorInvoice(id: string): Promise<VendorInvoiceWithRelations | undefined>;
  createVendorInvoice(invoice: InsertVendorInvoice, items: InsertVendorInvoiceItem[]): Promise<VendorInvoice>;
  updateVendorInvoice(id: string, invoice: Partial<InsertVendorInvoice>): Promise<VendorInvoice>;
  updateVendorInvoiceWithItems(id: string, invoice: InsertVendorInvoice, items: InsertVendorInvoiceItem[]): Promise<VendorInvoice>;
  deleteVendorInvoice(id: string): Promise<void>;
  updateVendorInvoiceStatus(id: string, status: string, paidAmount?: string): Promise<VendorInvoice>;

  // Inventory consumption operations
  getInventoryConsumptions(): Promise<InventoryConsumption[]>;
  getInventoryConsumption(id: string): Promise<InventoryConsumption | undefined>;
  createInventoryConsumption(consumption: InsertInventoryConsumption): Promise<InventoryConsumption>;
  getConsumptionsByItem(inventoryItemId: string): Promise<InventoryConsumption[]>;
  getConsumptionsByDateRange(startDate: string, endDate: string): Promise<InventoryConsumption[]>;

  // Analytics operations
  getDashboardMetrics(): Promise<{
    todayRevenue: number;
    todayAppointments: number;
    newCustomersThisWeek: number;
    monthlyProfit: number;
  }>;
  getCustomerFootfallMetrics(): Promise<{
    totalCustomers: number;
    returningCustomers: number;
    weeklyFootfall: number;
    customerRetentionRate: number;
  }>;
  getRevenueByDate(startDate: string, endDate: string): Promise<{ date: string; revenue: number }[]>;
  getPopularServices(): Promise<{ serviceId: string; serviceName: string; bookings: number; revenue: number }[]>;
  getRecentActivity(): Promise<any[]>;
}

// Use MemoryStorage as the main storage implementation (stores data in data.json file)
export const storage: IStorage = new MemoryStorage();