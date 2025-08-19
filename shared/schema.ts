import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  date,
  time,
  boolean,
  pgEnum
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User role enum
export const userRoleEnum = pgEnum('user_role', ['admin', 'staff']);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default('staff'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Customers table
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  preferences: text("preferences"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Staff table
export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  role: varchar("role").notNull(),
  salary: decimal("salary", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Services table
export const services = pgTable("services", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  duration: integer("duration").notNull(), // in minutes
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Appointment status enum
export const appointmentStatusEnum = pgEnum('appointment_status', ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']);

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull(),
  staffId: varchar("staff_id").notNull(),
  serviceId: varchar("service_id").notNull(),
  appointmentDate: date("appointment_date").notNull(),
  appointmentTime: time("appointment_time").notNull(),
  status: appointmentStatusEnum("status").default('scheduled'),
  notes: text("notes"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  isBilled: boolean("is_billed").default(false),
  billingNumber: varchar("billing_number"), // Unique billing number for billed appointments
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Transaction type enum
export const transactionTypeEnum = pgEnum('transaction_type', ['income', 'expense']);

// Expense category enum
export const expenseCategoryEnum = pgEnum('expense_category', ['salaries', 'utilities', 'supplies', 'rent', 'marketing', 'maintenance', 'other']);

// Payment method enum
export const paymentMethodEnum = pgEnum('payment_method', ['cash', 'upi', 'credit_card']);

// Financial transactions table
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: transactionTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  category: expenseCategoryEnum("category"),
  appointmentId: varchar("appointment_id"), // For income from appointments
  transactionDate: date("transaction_date").notNull(),
  paymentMethod: paymentMethodEnum("payment_method").default('cash'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Vendors table
export const vendors = pgTable("vendors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  contactPerson: varchar("contact_person"),
  email: varchar("email"),
  phone: varchar("phone"),
  address: text("address"),
  taxId: varchar("tax_id"), // GST number or tax identification
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Inventory items table
export const inventoryItems = pgTable("inventory_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  sku: varchar("sku").unique(), // Stock Keeping Unit
  barcode: varchar("barcode"),
  category: varchar("category"), // e.g., "hair_care", "styling_tools", "sanitizing", "towels"
  unit: varchar("unit").default('pieces'), // pieces, bottles, kg, etc.
  minStockLevel: integer("min_stock_level").default(0),
  currentStock: integer("current_stock").default(0),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }).default('0'),
  sellingPrice: decimal("selling_price", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vendor invoices table
export const vendorInvoices = pgTable("vendor_invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceNumber: varchar("invoice_number").notNull(),
  vendorId: varchar("vendor_id").notNull(),
  invoiceDate: date("invoice_date").notNull(),
  dueDate: date("due_date"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).default('0'),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }).default('0'),
  status: varchar("status").default('pending'), // pending, paid, overdue, cancelled
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vendor invoice items table
export const vendorInvoiceItems = pgTable("vendor_invoice_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceId: varchar("invoice_id").notNull(),
  inventoryItemId: varchar("inventory_item_id"),
  itemName: varchar("item_name").notNull(), // For items not in inventory
  description: text("description"),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inventory consumption table
export const inventoryConsumptions = pgTable("inventory_consumptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inventoryItemId: varchar("inventory_item_id").notNull(),
  quantity: integer("quantity").notNull(),
  reason: varchar("reason").notNull(), // 'service_usage', 'wastage', 'adjustment', 'sale', 'other'
  description: text("description"), // Additional details about the consumption
  appointmentId: varchar("appointment_id"), // Link to appointment if used for service
  userId: varchar("user_id"), // Who recorded the consumption
  consumptionDate: timestamp("consumption_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const customersRelations = relations(customers, ({ many }) => ({
  appointments: many(appointments),
}));

export const staffRelations = relations(staff, ({ many }) => ({
  appointments: many(appointments),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  appointments: many(appointments),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  customer: one(customers, {
    fields: [appointments.customerId],
    references: [customers.id],
  }),
  staff: one(staff, {
    fields: [appointments.staffId],
    references: [staff.id],
  }),
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  appointment: one(appointments, {
    fields: [transactions.appointmentId],
    references: [appointments.id],
  }),
}));

export const vendorsRelations = relations(vendors, ({ many }) => ({
  invoices: many(vendorInvoices),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ many }) => ({
  invoiceItems: many(vendorInvoiceItems),
  consumptions: many(inventoryConsumptions),
}));

export const vendorInvoicesRelations = relations(vendorInvoices, ({ one, many }) => ({
  vendor: one(vendors, {
    fields: [vendorInvoices.vendorId],
    references: [vendors.id],
  }),
  items: many(vendorInvoiceItems),
}));

export const vendorInvoiceItemsRelations = relations(vendorInvoiceItems, ({ one }) => ({
  invoice: one(vendorInvoices, {
    fields: [vendorInvoiceItems.invoiceId],
    references: [vendorInvoices.id],
  }),
  inventoryItem: one(inventoryItems, {
    fields: [vendorInvoiceItems.inventoryItemId],
    references: [inventoryItems.id],
  }),
}));

export const inventoryConsumptionsRelations = relations(inventoryConsumptions, ({ one }) => ({
  inventoryItem: one(inventoryItems, {
    fields: [inventoryConsumptions.inventoryItemId],
    references: [inventoryItems.id],
  }),
  appointment: one(appointments, {
    fields: [inventoryConsumptions.appointmentId],
    references: [appointments.id],
  }),
  user: one(users, {
    fields: [inventoryConsumptions.userId],
    references: [users.id],
  }),
}));

// Zod schemas for validation
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  salary: z.coerce.string().optional(),
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  price: z.coerce.string(),
  duration: z.coerce.number(),
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  price: z.coerce.string(),
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
}).extend({
  amount: z.coerce.string(),
});

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  unitCost: z.coerce.string().optional(),
  sellingPrice: z.coerce.string().optional(),
  minStockLevel: z.coerce.number().optional(),
  currentStock: z.coerce.number().optional(),
});

export const insertVendorInvoiceSchema = createInsertSchema(vendorInvoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  subtotal: z.coerce.string(),
  taxAmount: z.coerce.string().optional(),
  totalAmount: z.coerce.string(),
  paidAmount: z.coerce.string().optional(),
});

export const insertVendorInvoiceItemSchema = createInsertSchema(vendorInvoiceItems).omit({
  id: true,
  invoiceId: true,
  createdAt: true,
}).extend({
  quantity: z.coerce.number(),
  unitPrice: z.coerce.string(),
  totalPrice: z.coerce.string(),
  sku: z.string().optional(),
  category: z.string().optional(),
});

export const insertInventoryConsumptionSchema = createInsertSchema(inventoryConsumptions).omit({
  id: true,
  createdAt: true,
}).extend({
  quantity: z.coerce.number(),
});

// Vendor payment validation schema
export const vendorPaymentSchema = z.object({
  paymentAmount: z.coerce.number().min(0.01, "Payment amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "upi", "credit_card"], {
    errorMap: () => ({ message: "Please select a payment method" })
  }),
  notes: z.string().optional(),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type Staff = typeof staff.$inferSelect;

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type Vendor = typeof vendors.$inferSelect;

export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InventoryItem = typeof inventoryItems.$inferSelect;

export type InsertVendorInvoice = z.infer<typeof insertVendorInvoiceSchema>;
export type VendorInvoice = typeof vendorInvoices.$inferSelect;

export type InsertVendorInvoiceItem = z.infer<typeof insertVendorInvoiceItemSchema>;
export type VendorInvoiceItem = typeof vendorInvoiceItems.$inferSelect;

export type InsertInventoryConsumption = z.infer<typeof insertInventoryConsumptionSchema>;
export type InventoryConsumption = typeof inventoryConsumptions.$inferSelect;

export type VendorPayment = z.infer<typeof vendorPaymentSchema>;

// Extended types with relations
export type AppointmentWithRelations = Appointment & {
  customer: Customer;
  staff: Staff;
  service: Service;
};

export type VendorInvoiceWithRelations = VendorInvoice & {
  vendor: Vendor;
  items: (VendorInvoiceItem & {
    inventoryItem?: InventoryItem;
  })[];
};
