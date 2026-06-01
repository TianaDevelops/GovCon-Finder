# GovScout - Government Contracting Intelligence Platform

## Overview

GovScout is a full-stack web application that helps businesses discover and track federal government contracting opportunities. The platform integrates with SAM.gov to sync contract opportunities, provides AI-powered summaries of complex solicitations, and offers a premium onboarding checklist to guide users through the government contractor registration process.

Key features include:
- Search and filter federal contract opportunities from SAM.gov
- Advanced filtering: sort by recent/deadline/agency, filter by set-aside, NAICS, agency
- Business profile with smart matching (NAICS codes, certifications, services, preferred agencies)
- Save and track opportunities of interest
- AI-powered contract summarization using OpenAI
- **Prime tier ($99/mo)**: Full post-award contract management workspace
  - Contract workspace with 6 tabs: Overview, Deliverables, Financials, Compliance, Team, Modifications
  - CDRL (Contract Data Requirements) tracking with due dates, status, and overdue alerts
  - Invoice tracking with payment status, retainage, and WAWF/IPP payment method support
  - Budget burn rate dashboard with labor/material/overhead/fee breakdowns
  - Compliance calendar (small business reports, CPARS, FISMA, FedRAMP, SAM updates)
  - Contract team directory with labor categories, clearance levels, and hourly rates
  - Modification log tracking option exercises, ceiling increases, scope changes
- Premium subscription tier ($29/mo) with Stripe integration
- Gamified onboarding checklist with progress tracking and milestones
- Replit Auth for user authentication

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style variant)
- **Animations**: Framer Motion for page transitions and UI animations
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared/ for shared)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod validation schemas
- **Build**: esbuild for production bundling with selective dependency bundling for cold start optimization

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` with related models in `shared/models/`
- **Migrations**: Drizzle Kit with push-based schema sync (`db:push` command)
- **Tables**: opportunities, saved_opportunities, onboarding_steps, user_subscriptions, business_profiles, awarded_contracts, contract_deliverables, contract_invoices, contract_modifications, contract_compliance, contract_team, contract_budgets, conversations, messages, sessions, users

### Authentication
- **Provider**: Replit Auth via OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Implementation**: Passport.js with custom OIDC strategy in `server/replit_integrations/auth/`

### AI Integrations
- **Provider**: OpenAI via Replit AI Integrations
- **Features**: Contract summarization, chat functionality, image generation
- **Location**: `server/replit_integrations/` contains modular integration code for chat, image, and batch processing

### Payment Processing
- **Provider**: Stripe via Replit Stripe connector
- **Features**: Subscription management, checkout sessions, customer portal
- **Sync**: stripe-replit-sync package for webhook handling and data synchronization

### External Data Sync
- **SAM.gov API**: Syncs federal contract opportunities from SAM.gov public API
- **Implementation**: `server/sam-sync.ts` handles fetching and upserting opportunities
- **Schedule**: Automatic sync runs twice daily (every 12 hours) on server startup
- **Pagination**: Syncs all opportunities from the last 90 days, paginating through results
- **Rate Limits**: Non-federal API keys have 10 requests/day limit; app caches data locally so clients query the database (not SAM.gov directly)
- **Admin Endpoints**: 
  - `GET /api/admin/sync-status` - Check last sync time and opportunity count
  - `POST /api/admin/sync` - Manually trigger a sync (authenticated users only)

## External Dependencies

### APIs and Services
- **SAM.gov API**: Federal contracting opportunities data (requires `SAM_API_KEY` environment variable)
- **OpenAI API**: AI-powered features via Replit AI Integrations (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- **Stripe**: Payment processing via Replit Stripe connector
- **Replit Auth**: User authentication via OIDC (`ISSUER_URL`, `REPL_ID`)

### Database
- **PostgreSQL**: Primary data store (requires `DATABASE_URL` environment variable)

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption
- `SAM_API_KEY`: SAM.gov API key for contract sync
- `AI_INTEGRATIONS_OPENAI_API_KEY`: OpenAI API key via Replit
- `AI_INTEGRATIONS_OPENAI_BASE_URL`: OpenAI base URL via Replit
- Stripe credentials managed via Replit Stripe connector

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `stripe` / `stripe-replit-sync`: Payment processing
- `openid-client` / `passport`: Authentication
- `framer-motion`: Animations
- `date-fns`: Date formatting
- `zod`: Runtime validation
- `canvas-confetti`: Achievement celebrations