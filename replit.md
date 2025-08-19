# BarberPro Shop Management System

## Overview

BarberPro is a modern barbershop management system built with a full-stack TypeScript architecture. The application provides comprehensive tools for managing appointments, customers, staff, services, and finances with an Apple-inspired design aesthetic. It features a React frontend with shadcn/ui components, Express.js backend, and PostgreSQL database with Drizzle ORM for type-safe database operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite for fast development and building
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: shadcn/ui component library based on Radix UI primitives
- **Styling**: Tailwind CSS with custom Apple-inspired design tokens and color scheme
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Form Handling**: React Hook Form with Zod validation schemas
- **Charts**: Recharts for data visualization and analytics

### Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations and schema management
- **Authentication**: Replit OpenID Connect integration with session-based auth
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **API Design**: RESTful API with structured error handling and request logging

### Database Schema & Storage
- **Storage Type**: File-based storage using JSON file (data.json) for simple and reliable data persistence
- **Users**: Stores user authentication data from Replit OIDC
- **Customers**: Customer profiles with contact information and preferences
- **Staff**: Employee records with roles and salary information
- **Services**: Service catalog with pricing and duration
- **Appointments**: Booking system with status tracking and relationships to customers, staff, and services
- **Transactions**: Financial records for income and expense tracking
- **Sessions**: In-memory session storage for authentication

## Recent Changes

### August 19, 2025 - Database Configuration, UI Fixes & Advanced Reporting System
- **Database Setup**: Configured file-based storage using data.json for simple data persistence
- **Storage Configuration**: Updated storage implementation to use `MemoryStorage` for file-based operations
- **Database Schema Migration**: Successfully pushed database schema using `npm run db:push` command
- **Component Fixes**: Resolved duplicate default export error in billing-dialog.tsx component
- **Calendar Overlap Fix**: Fixed calendar widget overlap issues by constraining container bounds and improving popover positioning
- **Popover State Management**: Added controlled state for date picker popover to prevent UI overlays
- **Customer Edit Functionality**: Added complete customer editing functionality with edit buttons, update mutations, and form state management
- **Customer Form Enhancement**: Updated CustomerForm component to support both creating and editing customers with proper validation
- **Customer Search Enhancement**: Replaced appointment form customer dropdown with searchable input that prioritizes phone number search
- **Billing Workflow Fix**: Fixed appointment filtering to only show unbilled appointments in Appointments tab, billed appointments move to Billing tab automatically
- **Payment Method Integration**: Added payment method selection (Cash, UPI, Credit Card) to billing dialog with database schema support
- **Advanced Reporting System**: Implemented comprehensive reporting with multiple tabs and analytics:
  - Payment method reports with pie charts and transaction breakdowns
  - Staff performance analytics showing revenue, appointment counts, and service breakdowns
  - Daily billing reports with payment method distribution by date
  - Enhanced overview dashboard with summary statistics and recent activity
- **Backend API Extensions**: Added three new reporting endpoints for payment methods, staff performance, and daily billing analytics
- **Staff Management Enhancement**: Added comprehensive staff editing and status management functionality:
  - Edit staff information with pre-filled forms
  - Toggle active/inactive status with immediate UI updates
  - Fixed staff visibility - all staff visible in management, only active in appointments
  - Appointment form now filters to show only active staff members
- **Contact Uniqueness Validation**: Implemented comprehensive contact validation to prevent duplicate master data:
  - Phone numbers must be unique across all customers and staff
  - Email addresses must be unique across all customers and staff
  - Validation applies to both creation and updates with proper error messages
  - Prevents data integrity issues and duplicate contact information
- **App Startup**: Fixed application startup issues and confirmed server is running on port 5000
- **Updated Documentation**: Corrected replit.md to reflect current PostgreSQL storage configuration

### Authentication & Authorization
- **Provider**: Replit OpenID Connect (OIDC) for seamless authentication
- **Session Management**: Server-side sessions stored in PostgreSQL with configurable TTL
- **Security**: HTTP-only cookies, HTTPS enforcement, and session rotation
- **Authorization**: Route-level protection with middleware-based authentication checks

### Development & Build Process
- **Development**: Vite dev server with HMR for frontend, tsx for TypeScript execution
- **Building**: Vite for frontend bundling, esbuild for server-side bundling
- **Database Migrations**: Drizzle Kit for schema migrations and database management
- **Type Safety**: Shared TypeScript schemas between frontend and backend using Zod

### Key Design Patterns
- **Separation of Concerns**: Clear separation between client, server, and shared code
- **Type Safety**: End-to-end TypeScript with shared schemas and validation
- **Component Composition**: Reusable UI components with consistent design patterns
- **Error Boundaries**: Graceful error handling with user-friendly error messages
- **Responsive Design**: Mobile-first approach with adaptive layouts

## External Dependencies

### Database & Storage
- **File Storage**: JSON-based storage system with automatic persistence (data.json)
- **Data Management**: MemoryStorage class handles all CRUD operations with file sync

### Authentication Services  
- **Replit OIDC**: Integrated authentication provider for seamless login/logout
- **OpenID Client**: Standard OIDC client implementation with Passport.js strategy

### UI & Design System
- **Radix UI**: Comprehensive set of unstyled, accessible UI primitives
- **Lucide Icons**: Modern icon library with consistent styling
- **Google Fonts**: Inter font family for clean typography

### Development Tools
- **Vite Plugins**: Runtime error overlay and development cartographer for Replit
- **PostCSS**: CSS processing with Tailwind CSS and Autoprefixer
- **Date Utilities**: date-fns for reliable date manipulation and formatting

### Build & Runtime
- **esbuild**: Fast JavaScript bundler for production server builds
- **tsx**: TypeScript execution for development server
- **WebSocket Support**: ws library for Neon database connections