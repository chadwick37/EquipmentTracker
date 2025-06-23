# BRIM CRM - Agricultural & Construction Equipment Dealership CRM

## Overview

BRIM CRM is a full-stack customer relationship management system designed specifically for agricultural and construction equipment dealerships. The application helps manage sales pipelines, customer relationships, deals, and communications in one integrated platform.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript for type safety
- **Authentication**: Passport.js with local strategy and session-based auth
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Password Security**: Scrypt-based hashing with salt

### Data Storage
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with type-safe queries
- **Schema**: Centralized in `/shared/schema.ts` for frontend/backend consistency
- **Migrations**: Drizzle Kit for database schema management

## Key Components

### Core Entities
1. **Users**: Authentication, roles (manager/salesperson), and profile management
2. **People**: Customer/prospect contact management
3. **Deals**: Sales opportunity tracking with pipeline stages
4. **Activities**: Communication logging (calls, emails, meetings, notes)
5. **Tasks**: Todo management with due dates
6. **Lead Sources**: Attribution tracking for deal origins
7. **Company Settings**: Branding and business information

### Authentication & Authorization
- Session-based authentication with secure cookie handling
- Role-based access control (manager vs salesperson)
- Invitation system for user onboarding
- Password change functionality with validation

### External Integrations
- **Gmail Integration**: OAuth2-based email sync and sending
- **SendGrid**: Backup email delivery service
- **Google APIs**: Gmail API for email management

### UI Components
- Responsive design with mobile considerations
- Reusable component library based on Shadcn/ui
- Dark/light mode support via CSS variables
- Accessible form components with validation

## Data Flow

1. **Authentication Flow**: Login → Session Creation → Role-based Navigation
2. **Deal Management**: Lead Creation → Pipeline Progression → Activity Logging
3. **Communication**: Email Composition → Gmail/SendGrid Delivery → Activity Recording
4. **Data Synchronization**: Real-time updates via React Query invalidation

## External Dependencies

### Frontend Dependencies
- React ecosystem (React, ReactDOM, React Hook Form)
- TanStack Query for server state
- Radix UI primitives for accessible components
- Tailwind CSS for styling
- Wouter for routing
- Date-fns for date manipulation

### Backend Dependencies
- Express.js web framework
- Drizzle ORM with PostgreSQL adapter
- Passport.js for authentication
- SendGrid for email delivery
- Google APIs for Gmail integration
- bcryptjs for password hashing

### Development Tools
- Vite for frontend bundling
- TypeScript for type checking
- ESBuild for backend bundling
- Drizzle Kit for database management

## Deployment Strategy

- **Platform**: Replit with autoscale deployment
- **Build Process**: Vite builds frontend assets, ESBuild bundles server
- **Database**: PostgreSQL provisioned via Replit
- **Environment**: Production-ready with proper proxy trust settings
- **Static Assets**: Served from `/dist/public` directory

## Changelog
- June 17, 2025. Initial setup
- June 17, 2025. Implemented comprehensive lead assignment email notification system with user preference controls
- June 17, 2025. Fixed person assignment UI refresh issue and modified save behavior to stay on person page
- June 17, 2025. Fixed invitation resend error with proper response handling
- June 20, 2025. Implemented saved table views feature with create, read, update, and delete functionality for custom column configurations
- June 20, 2025. Enhanced saved views to include column filter states - investigating Handsontable filters API for proper capture and restoration
- June 20, 2025. Replaced Handsontable with DataTables for better filter control and more reliable table state management
- June 21, 2025. Added DataTables stateSave feature to persist table state (pagination, search, sorting) when users navigate between pages
- June 23, 2025. Implemented server-side table state persistence for People and Deals tables using DataTables API - state now persists even after logout/cache clear
- June 23, 2025. Enhanced saved views to also persist via DataTables state management - loaded views now maintain their state across sessions
- June 23, 2025. Added advanced column filtering with dropdown search for categorical data, autocomplete suggestions for text fields, and date range pickers for date columns

## User Preferences

Preferred communication style: Simple, everyday language.