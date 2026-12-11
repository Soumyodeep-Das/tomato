# TOMATO — Freelance Project & Milestone Marketplace

TOMATO is a full-stack freelance project and milestone management marketplace built for structured, transparent delivery between **Clients** and **Freelancers**.

> **Academic Scope Notice:** All payment records, balances, and release references (`SIM-*`) in TOMATO are simulated database records created upon milestone approval. No real payment gateway, escrow, or financial transfer takes place.

## Technology Stack

- **Framework:** Next.js 16 (App Router, Cache Components, React Compiler, Turbopack)
- **UI & Styling:** React 19, Tailwind CSS 4, Lucide Icons, Sonner
- **Authentication & Storage:** Supabase Auth (`@supabase/ssr`) and Supabase Storage
- **Database & ORM:** Neon Serverless PostgreSQL + Drizzle ORM & Drizzle Kit
- **Validation & Testing:** Zod v4, Vitest, Playwright

## Documentation

Architecture, schema, routes, business rules, and roadmap specifications are documented in `docs/`:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/ERD.md`](docs/ERD.md)
- [`docs/PAGES.md`](docs/PAGES.md)
- [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md)
- [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)

## Setup & Environment Variables

1. Copy `.env.example` to `.env.local` and configure all required credentials:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_APP_URL`
   - `DATABASE_URL` (Neon PostgreSQL connection string; server-only)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)

2. Install dependencies:

```bash
npm install
```

3. Push / apply database migrations and seed baseline categories & skills:

```bash
npm run db:migrate
npm run db:seed
```

## Development & Verification Commands

```bash
npm run dev          # Start local Next.js development server
npm run typecheck    # Run strict TypeScript checking
npm run lint         # Run ESLint across the repository
npm test             # Run Vitest unit & service test suite
npm run build        # Build production Next.js bundle
npm run test:e2e     # Run Playwright smoke suite against production build
```
