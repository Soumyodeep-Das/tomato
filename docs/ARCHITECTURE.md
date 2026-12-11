# TOMATO — System Architecture

> **Status:** Architecture Planning Document (Phase 1)  
> **Target Stack:** Next.js 16.5.1 (App Router, Cache Components, React Compiler), React 19.3.1, TypeScript (strict), Tailwind CSS 4.3.3, Supabase Auth & Storage, Neon PostgreSQL, Drizzle ORM.

---

## 1. Project Overview

**TOMATO** is a freelance project and milestone management marketplace connecting **clients** who need scoped professional work delivered with **freelancers** who provide specialized services.

Unlike generic job boards, TOMATO centers the post-hire workflow around **structured milestones**, **versioned deliverable submissions**, **explicit client approval/rejection loops**, and **clearly labeled simulated payment records**. All financial activity is strictly simulated for academic/project demonstration purposes; no real payment gateways, escrow accounts, or monetary transfers are implemented.

### Core Platform Roles
- **Client:** Publishes projects, evaluates freelancer proposals, accepts one winning proposal, establishes/manages the agreed milestone plan, reviews submitted deliverables, approves or rejects milestones, views simulated payment records, and submits post-completion reviews.
- **Freelancer:** Configures a professional profile, discovers and bookmarks projects, submits proposals with milestone breakdowns, manages accepted projects, submits versioned deliverables against sequential/dependent milestones, addresses rejection feedback, and tracks simulated payouts.

---

## 2. Functional Requirements

### 2.1 Mandatory MVP Scope
1. **Authentication & Role-Based Onboarding:**
   - Email/password registration, login, logout, email verification, password reset, and optional Google OAuth via Supabase Auth.
   - Explicit one-time role selection (`client` or `freelancer`) persisted in Neon; immutable from client input.
   - Role-specific onboarding and editable profiles (including profile completion indicator and freelancer availability status).
2. **Project Management & Discovery:**
   - Clients can create, edit (while draft/open), publish, and close projects with title, description, category, required skills, budget type (`fixed` or `hourly`), min/max budget, deadline, expected duration, and optional attachments.
   - Public/freelancer project discovery with keyword search, category, skills, budget range, status filters, sorting, and cursor/offset pagination.
   - Freelancer project bookmarking.
3. **Proposal Management:**
   - Freelancers submit proposals with cover letter, proposed price, estimated duration, and proposed milestone breakdown.
   - Prevention of duplicate active proposals per freelancer per project.
   - Project owners evaluate proposals, reject individual proposals, or atomically accept **one** proposal (assigning the freelancer, transitioning project to `in_progress`, rejecting competing pending proposals, and seeding agreed milestones).
4. **Milestone & Dependency Management:**
   - Ordered milestones (`sequence_number`) with optional predecessor dependency (`depends_on_milestone_id`).
   - Enforced sequential/dependency readiness: a milestone cannot be submitted until its required predecessor milestone(s) are `approved`.
   - Visual project progress, deadline indicators, pending reviews, and milestone timeline.
5. **Deliverable Submission & Review:**
   - Assigned freelancer submits versioned deliverables (description, notes, private file attachments, external links).
   - Preserves full submission history across rejections and resubmissions.
   - Project owner approves or rejects with recorded reviewer identity, decision, feedback, and timestamp.
6. **Simulated Payments & Project History:**
   - Milestone approval atomically creates a simulated payment record (`pending` -> `released_simulated`), clearly labeled **"Simulated"** throughout the UI.
   - Dedicated project history view showing completed milestones, deliverable revisions, and simulated payment records.
7. **Notifications, Activity Timeline & Post-Completion Reviews:**
   - In-app notifications for proposals, acceptances/rejections, deliverable submissions, reviews, and simulated payments.
   - Immutable project activity log (`project_activity_logs`).
   - Client-to-freelancer rating and review after project completion.

### 2.2 Evaluation of Section 7 Optional Features (MVP vs. Post-MVP)

| Feature | Classification | Architectural Rationale |
|---|---|---|
| Search pagination (#7) | **MVP (Mandatory)** | Essential for bounded query payloads and scalable project discovery. |
| Empty, loading & error states (#10) | **MVP (Mandatory)** | Required for resilient React 19 / Next.js 16 `<Suspense>` streaming UX. |
| In-app notifications (#2) | **MVP (Included)** | Directly drives proposal, milestone, and review feedback loops; low schema complexity. |
| Project activity timeline (#5) | **MVP (Included)** | Provides auditability for state transitions via `project_activity_logs`. |
| Project bookmarking (#3) | **MVP (Included)** | Lightweight join table (`bookmarks`) that improves freelancer discovery UX. |
| Freelancer availability status (#4) | **MVP (Included)** | Single enum attribute on `freelancer_profiles`; high marketplace signal, negligible cost. |
| Profile completion indicator (#8) | **MVP (Included)** | Pure derived computation over profile fields; encourages complete onboarding. |
| Freelancer reviews & ratings (#1) | **MVP (Included)** | Closes the post-completion marketplace loop (`reviews` table). |
| Dashboard analytics (#9) | **MVP (Lightweight)** | Server-aggregated KPIs, milestone progress bars, and simulated earnings summaries without heavy client charting bloat. |
| Client-freelancer messaging (#6) | **Post-MVP Extension** | Adds real-time/polling thread complexity; MVP covers task communication via proposal cover letters, deliverable notes, and review feedback. |
| Project cancellation & dispute reporting (#11) | **Post-MVP Extension** | Requires admin moderation workflows and arbitration states outside MVP scope. |

---

## 3. Non-Functional Requirements

- **Security:** Zero trust of client-supplied user IDs or roles; server-side Supabase session verification on every protected read/mutation; strict resource-ownership checks; Zod validation at all boundaries; private deliverable storage with short-lived signed URLs; zero exposure of Neon connection strings or service-role keys to client bundles.
- **Data Integrity:** ACID transactions for multi-record state transitions (proposal acceptance, deliverable approval + simulated payment creation); database-level unique constraints and `CHECK` constraints preventing negative budgets, duplicate active proposals, or dual proposal acceptances.
- **Type Safety:** Strict TypeScript (`strict: true`, no `any`), end-to-end typed Drizzle schemas, and Zod-inferred DTOs.
- **Performance & Rendering:** Next.js 16 Cache Components (`cacheComponents: true`) with `partialPrefetching: true`; static/cached shells for public taxonomy and marketing content, paired with granular `<Suspense>` boundaries for dynamic request-time user data.
- **Accessibility & Responsiveness:** Keyboard-navigable controls, semantic landmarks, WCAG AA contrast across `#FF312E` / `#FFFFFA` / `#000103` / `#333138`, responsive mobile-first layouts across dashboards and tables.

---

## 4. Proposed Technology Stack

### 4.1 Existing Baseline (Verified in Phase 0)
- `next`: `16.5.1` (Turbopack default, `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`, `proxy.ts` convention)
- `react` / `react-dom`: `19.3.1`
- `tailwindcss`: `4.3.3` with `@tailwindcss/turbopack`
- `typescript`: `^5` (strict mode enabled)
- `eslint`: `^10` with `eslint-config-next` `16.5.1`
- `babel-plugin-react-compiler`: `1.0.0`

### 4.2 Recommended Additions (Approved at Implementation Gate)

| Package | Purpose | Rationale |
|---|---|---|
| `@supabase/supabase-js`, `@supabase/ssr` | Authentication & private file storage | Official Supabase SSR integration compatible with Next.js 16 cookie & proxy model. |
| `@neondatabase/serverless`, `drizzle-orm` | Neon PostgreSQL driver & ORM | WebSocket `Pool` driver (`drizzle-orm/neon-serverless`) supports true interactive `db.transaction()`. |
| `drizzle-kit` (dev) | Schema introspection & SQL migrations | Official migration toolchain for Drizzle ORM. |
| `zod` | Schema validation | Runtime validation for Server Actions, Route Handlers, and environment variables. |
| `react-hook-form`, `@hookform/resolvers` | Complex multi-step forms | Clean client-side UX for onboarding, project creation, and milestone builders paired with Zod schemas. |
| `lucide-react` | Iconography | Tree-shakeable, consistent stroke icons matching editorial UI. |
| `sonner` | Toast notifications | Lightweight, accessible toast system compatible with React 19. |
| `server-only` | Server module guard | Compile-time guarantee that Neon DB, Drizzle, and DAL files cannot be imported into Client Components. |
| `vitest`, `@playwright/test` (dev) | Unit, integration & E2E verification | Tests state machines, authorization rules, and end-to-end flows. |

---

## 5. High-Level System Architecture

```mermaid
flowchart TB
    Browser["User Browser (Client Components + HTML Shell)"]
    Proxy["Next.js 16 src/proxy.ts (Supabase JWT Claims & Token Refresh)"]
    NextServer["Next.js 16 App Router (Server Components, Server Actions, Route Handlers)"]
    DAL["Server Domain Services & Data Access Layer (server-only + Zod + AuthZ)"]
    SupabaseAuth["Supabase Auth (Identity, Sessions, OAuth, Email Verification)"]
    SupabaseStorage["Supabase Storage (Avatars, Private Deliverables & Attachments)"]
    NeonDB["Neon PostgreSQL (Primary Application Database via Drizzle Pool)"]

    Browser -->|"HTTPS Request / Form Action"| Proxy
    Proxy -->|"Refreshed Auth Cookies"| NextServer
    Browser <-->|"OAuth / Auth PKCE & Signed File Upload/Download"| SupabaseAuth
    Browser <-->|"Signed URL Direct Transfer"| SupabaseStorage
    NextServer -->|"Auth Verification (getUser)"| SupabaseAuth
    NextServer --> DAL
    DAL -->|"Signed URL Minting / File Metadata Check"| SupabaseStorage
    DAL -->|"Parameterized Queries & ACID Transactions"| NeonDB
```

---

## 6. Frontend Architecture

### 6.1 Server-First Component Model & Cache Components
Phase 0 reconnaissance confirmed `next.config.ts` enables `cacheComponents: true`, `partialPrefetching: true`, and `reactCompiler: true`. This dictates a strict rendering discipline:
- **Public & Reference Data (`"use cache"`):** Static landing sections and shared lookup catalogs (`categories`, `skills`) are cached with `cacheLife('hours')` and `cacheTag('categories')` / `cacheTag('skills')`, allowing them to prerender into the static shell.
- **Dynamic Request-Time Data (`<Suspense>`):** Any component reading `cookies()`, `headers()`, `searchParams`, or per-user Neon queries is pushed down into dedicated async Server Components wrapped in `<Suspense fallback={<Skeleton />}>`. Top-level layouts must **not** `await` session reads outside `<Suspense>`, preventing blocking-route build errors.
- **Client Components (`"use client"`):** Strictly scoped to interactive islands (filter bars, milestone builders, React Hook Form inputs, file uploaders, dropdown menus, toast triggers). No direct DB or secret access.
- **React Compiler Compatibility:** Avoid mutating props/state in place, write pure render functions, and follow standard React hook rules so `babel-plugin-react-compiler` optimizes without bailouts.

### 6.2 Brand & Design System Tokens
Defined in `src/app/globals.css` using Tailwind CSS v4 `@theme inline` and CSS custom properties:
- **Primary Brand:** `--color-tomato: #FF312E` (Tomato Red — primary CTAs, active indicators, brand accents)
- **Surfaces:** `--color-warm-white: #FFFFFA` (Warm White — primary canvas), subtle neutral off-whites (`#F6F5F0`, `#ECEAE3`) for card elevation and table headers without heavy gradients.
- **Ink & Structure:** `--color-near-black: #000103` (headlines, high-contrast ink), `--color-charcoal: #333138` (body copy, secondary chrome, muted borders).
- **Semantic Accents:** Muted emerald (`#15803D`) for approved/released-simulated states, amber (`#B45309`) for pending reviews/deadlines, crimson (`#B91C1C`) for rejections/errors.
- **Typography:** `Geist` (`--font-geist-sans`) for bold editorial headings and clean UI, `Geist Mono` (`--font-geist-mono`) for budgets, milestone amounts, timestamps, and simulated payment IDs.

---

## 7. Backend Architecture

TOMATO follows a clean, layered server architecture inside `src/server/`:

1. **Transport Boundary (`app/**/actions.ts` & `app/api/**/route.ts`):**
   - Parses incoming `FormData` or JSON payloads.
   - Invokes Zod schemas from `src/lib/validations/`.
   - Resolves authenticated identity via `requireAuth()` / `requireRole()` / `requireOnboardedUser()`.
   - Delegates to Domain Services and maps typed errors to clean UI responses or HTTP status codes.
   - Calls `revalidatePath()` / `updateTag()` after successful mutations.
2. **Domain Services (`src/server/services/`):**
   - Encapsulates all business rules, state machine validation, ownership checks, and multi-table transactions (`db.transaction(...)`).
   - Emits `project_activity_logs` and `notifications` inside the same transaction (or immediately after commit for non-critical notifications, though in-transaction guarantees consistency).
3. **Data Access Layer (`src/server/dal/` & `src/server/db/`):**
   - Houses Drizzle schema, connection pool (`src/server/db/index.ts`), and composable query functions guarded by `import 'server-only'`.
   - Uses React `cache()` for request-level deduplication of `getCurrentProfile()` within a single SSR render pass.

---

## 8. Authentication Architecture

Supabase Auth is the **sole identity and authentication provider**:
- **Clients:**
  - `src/lib/supabase/browser.ts`: `createBrowserClient` for client-side OAuth initiation or password update flows where required.
  - `src/lib/supabase/server.ts`: `createServerClient` bound to Next.js `await cookies()`.
- **Session Refresh (`src/proxy.ts`):**
  - Next.js 16 deprecates `middleware.ts` in favor of `src/proxy.ts` exporting `proxy(request: NextRequest)`.
  - Calls `supabase.auth.getClaims()` immediately after `createServerClient` (with no intervening logic to prevent token refresh race conditions) to verify JWT signatures and refresh expired cookies.
  - Performs **optimistic route gating** only (redirecting unauthenticated requests from `/dashboard`, `/client`, `/freelancer`, `/onboarding`, `/settings` to `/login`). Never relies solely on `proxy.ts` for data authorization.
- **Identity Verification in Server Components & Actions:**
  - Every protected Server Component, Server Action, and Route Handler calls `supabase.auth.getUser()` (which validates the session against the Supabase Auth server, avoiding stale JWT claims if a user was banned or logged out globally).
  - Resolves `user.id` (UUID) against Neon's `profiles.supabase_user_id` (`UNIQUE NOT NULL`).
- **Role Immutability:**
  - During onboarding, the user selects `client` or `freelancer` once, creating the `profiles` row and corresponding `client_profiles` or `freelancer_profiles` row in a transaction.
  - Subsequent mutations reject any attempt to change `role`.

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Proxy as "Next.js src/proxy.ts"
    participant RSC as "Server Component / Action"
    participant SupaAuth as "Supabase Auth"
    participant Neon as "Neon PostgreSQL (Drizzle)"

    User->>Browser: Navigate to /client/dashboard
    Browser->>Proxy: GET /client/dashboard (with auth cookies)
    Proxy->>SupaAuth: supabase.auth.getClaims()
    alt Token valid or refreshed
        SupaAuth-->>Proxy: Claims + refreshed cookies
        Proxy-->>RSC: Forward request with updated cookies
        RSC->>SupaAuth: supabase.auth.getUser()
        SupaAuth-->>RSC: Verified Auth User (uuid)
        RSC->>Neon: SELECT * FROM profiles WHERE supabase_user_id = uuid
        alt Profile missing (not onboarded)
            RSC-->>Browser: Redirect -> /onboarding
        else Profile role != client
            RSC-->>Browser: Redirect -> /freelancer/dashboard (or 403)
        else Authorized Client
            RSC-->>Browser: Stream Client Dashboard HTML
        end
    else Missing or invalid session
        Proxy-->>Browser: Redirect -> /login?next=/client/dashboard
    end
```

---

## 9. Database Architecture (Neon + Drizzle ORM)

### 9.1 Driver Selection: Why `neon-serverless` `Pool` over `neon-http`
Drizzle ORM offers two Neon drivers:
- `drizzle-orm/neon-http` (`neon()`): Stateless HTTP `fetch` per query. **Does not support interactive multi-statement transactions** (`db.transaction(async (tx) => ...)`), because each HTTP call is independent.
- `drizzle-orm/neon-serverless` (`Pool` from `@neondatabase/serverless`): Uses WebSockets over a pooled connection, **fully supporting interactive ACID transactions**, `SELECT ... FOR UPDATE` row locks, and sequential read-then-write checks.

**Decision:** TOMATO uses **`@neondatabase/serverless` (`Pool`) with `drizzle-orm/neon-serverless`**, because critical workflows—such as proposal acceptance (locking the project, verifying status, accepting one proposal, rejecting all others, creating milestones, and logging activity) and deliverable approval (updating deliverable, milestone, creating simulated payment, checking project completion)—**require true interactive ACID transactions**.

### 9.2 Drizzle-Only Data Access Rule
- All application tables reside exclusively in Neon PostgreSQL.
- Drizzle ORM (`src/server/db/schema/`) is the single source of truth for schema definitions, relations, types, and `drizzle-kit` SQL migrations (`drizzle/`).
- Supabase Database (PostgREST) is **never** used for application data.

---

## 10. Data Flow: Next.js, Supabase, Neon & Drizzle

### Example: Proposal Acceptance & Project Assignment Flow

```mermaid
sequenceDiagram
    actor Client
    participant UI as "Client Project Proposals UI"
    participant Action as "acceptProposalAction (Server Action)"
    participant Supa as "Supabase Auth"
    participant Service as "ProposalService"
    participant Neon as "Neon DB (db.transaction)"

    Client->>UI: Click "Accept Proposal"
    UI->>Action: invoke({ projectId, proposalId })
    Action->>Action: Zod validate UUIDs
    Action->>Supa: supabase.auth.getUser()
    Supa-->>Action: Verified user.id
    Action->>Service: acceptProposal(user.id, proposalId)
    Service->>Neon: BEGIN TRANSACTION
    Service->>Neon: Load caller profile (assert role === 'client')
    Service->>Neon: SELECT project ... FOR UPDATE (assert owner === profile.id && status === 'open')
    Service->>Neon: SELECT proposal ... FOR UPDATE (assert project_id matches && status === 'pending')
    Service->>Neon: UPDATE proposals SET status='accepted' WHERE id=proposalId
    Service->>Neon: UPDATE proposals SET status='rejected' WHERE project_id=projectId AND id!=proposalId AND status='pending'
    Service->>Neon: UPDATE projects SET status='in_progress', assigned_freelancer_id=..., accepted_proposal_id=...
    Service->>Neon: INSERT INTO milestones (copied from proposal_milestones or default milestone)
    Service->>Neon: INSERT INTO notifications & project_activity_logs
    Service->>Neon: COMMIT
    Neon-->>Service: Success
    Service-->>Action: Result
    Action->>Action: revalidatePath('/client/projects/...')
    Action-->>UI: { ok: true } -> Toast + updated view
```

---

## 11. Authorization Strategy

### 11.1 Defense-in-Depth Model
1. **Route Proxy (`src/proxy.ts`):** Optimistic session presence check for private route prefixes; prevents unauthenticated flashes.
2. **Server-Side Auth Helper (`src/server/auth.ts`):** Calls `supabase.auth.getUser()` and joins Neon `profiles` to obtain canonical `{ authUserId, profileId, role, onboardingCompleted }`. Never accepts `profileId` or `role` from request parameters.
3. **Resource Ownership & Participant Guards (`src/server/services/guards.ts`):** Every query and mutation resolves resource ownership in SQL or inside the transaction before performing work.

### 11.2 Permission Matrix Enforcement

| Action | Required Permission | Server Verification |
|---|---|---|
| Publish / edit / close project | Authenticated `client` + `project.client_id === caller.profileId` | Role check + ownership check in `ProjectService` |
| Bookmark project | Authenticated `freelancer` | Role check in `BookmarkService` |
| Submit / withdraw proposal | Authenticated `freelancer` + `proposal.freelancer_id === caller.profileId` | Role check + project `open` check + unique active proposal check |
| Accept / reject proposal | `project.client_id === caller.profileId` | Project ownership check + `FOR UPDATE` lock |
| Create / modify agreed milestones | `project.client_id === caller.profileId` (within agreed workflow rules) | Project ownership check + state check (cannot edit approved/submitted milestones) |
| Submit / resubmit deliverable | `project.assigned_freelancer_id === caller.profileId` | Assigned freelancer check + milestone dependency readiness check |
| Approve / reject deliverable | `project.client_id === caller.profileId` | Project ownership check + deliverable `pending_review` check |
| View private project activity / deliverables / simulated payments | `caller.profileId` is `project.client_id` OR `project.assigned_freelancer_id` | Participant predicate on every read & signed-URL mint |
| Submit post-completion review | `project.client_id === caller.profileId` + `project.status === 'completed'` | Ownership + completion check + unique review per project |

### 11.3 Strategy Limitations (Documented)
- **No PostgreSQL Row-Level Security (RLS) on Neon:** Because authentication lives in Supabase and application data lives in Neon, Neon does not natively hold Supabase JWT claims per query. Therefore, **the server-side Data Access Layer and Services are the mandatory security perimeter**. Any future direct client-to-DB access is forbidden; only server-side Next.js code holds `DATABASE_URL`.
- **Single-role per account:** Users choose either `client` or `freelancer` at onboarding. Supporting dual-role switching in the future would require a `profile_roles` join table and active-workspace context.

---

## 12. API and Server-Action Strategy

- **Server Actions (`src/server/actions/*.ts`):** Primary mutation mechanism for authenticated forms and interactive buttons (creating projects, submitting proposals, accepting proposals, creating milestones, submitting/reviewing deliverables, marking notifications read).
  - Return a uniform discriminated union: `{ success: true; data: T } | { success: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]> } }`.
  - Never throw raw database errors to the client.
- **Route Handlers (`src/app/api/**` & `src/app/auth/**`):**
  - `GET /auth/callback`: Exchanges Supabase PKCE/OAuth/email confirmation `code` for session cookies and routes to `/onboarding` or role dashboard.
  - `POST /api/uploads/sign` (or Server Action): Validates file metadata (MIME, size, extension) and verifies participant authorization before returning a short-lived Supabase Storage signed upload/download URL.
  - `GET /api/deliverables/[deliverableId]/files/[fileId]`: Verifies project participant access in Neon, then streams or redirects to a short-lived (60s) signed Supabase Storage download URL so private deliverables are never exposed via guessable URLs.
  - `GET /api/health`: Lightweight readiness check verifying app boot and Neon connectivity (no secrets exposed).

---

## 13. File Storage Strategy

- **Storage Provider:** Supabase Storage (exclusively for binary objects: avatars, optional project attachments, and milestone deliverables). Metadata, storage paths, MIME types, and byte sizes are persisted in Neon (`profiles.avatar_path`, `project_attachments`, `deliverable_attachments`).
- **Bucket Architecture:**
  1. `avatars` (public-read or signed-read; user-scoped upload path `avatars/{supabase_user_id}/{uuid}.{ext}`): Images only (`image/jpeg`, `image/png`, `image/webp`), max 2 MB.
  2. `project-attachments` (**private** bucket; path `projects/{project_id}/{uuid}.{ext}`): PDF, PNG, JPG, WEBP, ZIP, TXT, MD; max 10 MB. Accessible to authenticated users viewing open projects or project participants once in progress.
  3. `deliverables` (**private** bucket; path `projects/{project_id}/milestones/{milestone_id}/{uuid}.{ext}`): PDF, PNG, JPG, WEBP, ZIP, TXT, MD, DOCX; max 25 MB. **Never public.**
- **Security Controls:**
  - Server-side validation of allowed extensions, MIME types, and file sizes before minting signed upload URLs and again before persisting attachment records.
  - Filename sanitization (UUID object keys in storage; original filename stored safely in Neon for `Content-Disposition` download headers).
  - Private deliverable downloads always pass through an authenticated server authorization check (`client_id` or `assigned_freelancer_id`) before issuing a 60-second signed URL.

---

## 14. Error Handling Strategy

- **Typed Domain Errors (`src/server/errors.ts`):**
  - `UnauthenticatedError` -> redirect to `/login` or `401`
  - `ForbiddenError` -> `403` / Next.js `forbidden()`
  - `NotFoundError` -> `404` / Next.js `notFound()`
  - `ValidationError` -> field-level Zod errors returned to form
  - `ConflictError` (e.g., duplicate active proposal, concurrent proposal acceptance) -> `409` friendly banner/toast
  - `InvalidStateTransitionError` (e.g., submitting milestone before predecessor approved) -> `422` clear business-rule message
- **UI Error Boundaries:**
  - Route-level `error.tsx` and `not-found.tsx` in `(app)` and `(public)` groups so unexpected failures remain recoverable without crashing navigation.
  - Server Action errors surface via inline form field messages and `sonner` error toasts.
  - Structured server-side error logging (request context + error code, never logging tokens, passwords, or `DATABASE_URL`).

---

## 15. Security Considerations

- **IDOR Prevention:** All project, proposal, milestone, deliverable, notification, and simulated payment lookups include participant/owner predicates on the server.
- **Race Conditions & Duplicate Submissions:**
  - Partial unique index on `proposals(project_id, freelancer_id) WHERE status IN ('pending', 'accepted')` prevents duplicate active proposals at the DB level.
  - Partial unique index on `proposals(project_id) WHERE status = 'accepted'` guarantees at most **one** accepted proposal per project even under concurrent requests.
  - `SELECT ... FOR UPDATE` row locks inside `db.transaction()` prevent double-approval of deliverables or concurrent milestone submission/acceptance races.
- **State Machine Guards:** Explicit transition maps validate `from -> to` transitions on projects, proposals, milestones, deliverables, and simulated payments.
- **Rate Limiting:** Lightweight in-memory / DB-backed sliding-window guard for sensitive actions (proposal submissions, deliverable submissions, auth retries). *Limitation:* In multi-instance serverless deployments without Redis/Upstash, in-memory limiters are per-instance; critical uniqueness and state locks are therefore additionally enforced in PostgreSQL.
- **Transport & Secrets:** `DATABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (only used server-side for Storage signed URLs if needed) are never prefixed with `NEXT_PUBLIC_` and live inside `server-only` modules.

---

## 16. Deployment Architecture

- **Application Host:** Vercel (or Node.js container) running Next.js 16 App Router (Node.js runtime for routes/actions using `@neondatabase/serverless` WebSocket `Pool`, plus Edge/Node compatible `src/proxy.ts`).
- **Database:** Neon PostgreSQL (serverless compute with branching for `dev` / `preview` / `prod`). Migrations applied via `drizzle-kit migrate` in CI/CD before rollout.
- **Auth & Storage:** Supabase Cloud project (Auth URL/redirect allowlists configured for local + production domains; private Storage buckets provisioned via setup script/IaC).
- **Environment Variables:**
  - Public: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`
  - Server-only: `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (for server-signed private storage operations)

---

## 17. Suggested Folder Structure

```text
tomato/
├── docs/                               # Architecture, ERD, Pages, Business Rules, Roadmap
├── drizzle/                            # Generated SQL migrations & snapshots
├── public/                             # TOMATO logos, favicons, webmanifest
├── src/
│   ├── proxy.ts                        # Next.js 16 request proxy (Supabase getClaims refresh + route gate)
│   ├── app/
│   │   ├── globals.css                 # Tailwind v4 tokens (#FF312E, #FFFFFA, #000103, #333138)
│   │   ├── layout.tsx                  # Root layout (Geist fonts, Toaster)
│   │   ├── (public)/                   # Landing page, /projects browse, /freelancers/[id]
│   │   ├── (auth)/                     # /login, /register, /forgot-password, /reset-password, /auth/callback
│   │   ├── (onboarding)/               # /onboarding (role selection & setup)
│   │   ├── (app)/                      # Authenticated shell + <Suspense> boundaries
│   │   │   ├── client/                 # Client dashboard, projects, proposals, reviews, payments
│   │   │   ├── freelancer/             # Freelancer dashboard, proposals, active work, payments, bookmarks
│   │   │   ├── projects/[id]/          # Shared participant workspace (milestones, deliverables, history)
│   │   │   ├── notifications/          # Full notifications inbox
│   │   │   └── settings/               # Profile & account settings
│   │   └── api/                        # /api/health, /api/deliverables/.../files/...
│   ├── components/
│   │   ├── ui/                         # Design-system primitives (Button, Card, Badge, Input, Modal, EmptyState)
│   │   ├── layout/                     # Navbar, Sidebar, RoleNav, NotificationBell, UserMenu
│   │   └── domain/                     # ProjectCard, ProposalForm, MilestoneTimeline, DeliverableReviewPanel
│   ├── lib/
│   │   ├── env.ts                      # Zod-validated environment configuration
│   │   ├── supabase/                   # browser.ts, server.ts, admin.ts (server-only for storage)
│   │   └── validations/                # Zod schemas shared by forms & Server Actions
│   └── server/
│       ├── auth.ts                     # server-only session + Neon profile resolver
│       ├── errors.ts                   # Typed DomainError hierarchy
│       ├── db/
│       │   ├── index.ts                # Drizzle Pool client (neon-serverless)
│       │   └── schema/                 # Modular Drizzle table & relation definitions
│       ├── dal/                        # Read queries (with React cache() & "use cache" for catalogs)
│       ├── services/                   # Transactional business logic & state machine enforcement
│       └── actions/                    # Typed Next.js Server Actions
├── drizzle.config.ts
├── next.config.ts
└── vitest.config.ts
```

---

## 18. Major Architectural Decisions & Rationale

1. **`neon-serverless` `Pool` over `neon-http`:** Chosen so multi-step operations (proposal acceptance, deliverable approval + simulated payment) execute inside genuine PostgreSQL `BEGIN ... COMMIT` transactions with row locks.
2. **Next.js 16 `src/proxy.ts` + `<Suspense>` Cache Components:** Reconciles the pre-configured `cacheComponents: true` in `next.config.ts` with Supabase SSR (`getClaims()` in proxy, `getUser()` inside Suspense-wrapped Server Components).
3. **Server Actions as Primary Mutation Layer:** Eliminates boilerplate REST endpoints for standard UI mutations while preserving end-to-end TypeScript types and automatic `revalidatePath` integration; Route Handlers are reserved for OAuth callback, healthcheck, and authenticated file download redirects.
4. **Private Deliverable Storage via Signed URLs:** Keeps binary deliverables off Neon (preventing DB bloat) while enforcing participant authorization on every download.
5. **Immutable Role Assignment in MVP:** Prevents privilege confusion and role-hopping attacks by locking the user's `client` or `freelancer` role during onboarding.

---

## 19. Potential Risks & Limitations

- **Broken Baseline Entrypoint (Phase 0 Finding):** `src/app/page.tsx` currently contains an incomplete `return ( );` statement that prevents `next build` until replaced during Phase 1/2 of implementation.
- **Cache Components Learning Curve:** With `cacheComponents: true` and `partialPrefetching: true`, any accidental uncached `cookies()` or DB read outside `<Suspense>` will fail static/prerender validation at build time. Every authenticated route must enforce `<Suspense>` boundaries around dynamic content.
- **Serverless Connection Scaling:** Using WebSocket `Pool` with Neon serverless handles interactive transactions well, but each cold serverless worker opens pool connections; pool `max` size should remain modest (e.g., `max: 5` in serverless) and connect via Neon's pooled connection string where supported.
- **In-Memory Rate Limiting Limitation:** Without an external Redis store, rate limiting in serverless functions is best-effort per warm instance; hard business invariants (duplicate proposals, dual acceptance) are therefore backed by PostgreSQL unique constraints.
- **Academic Payment Simulation:** Simulated payment statuses (`pending`, `released_simulated`, `cancelled`) carry explicit UI disclaimers and have no ledger reconciliation with external payment processors.
