# TOMATO — Implementation Roadmap

> **Status:** Implementation Plan (Phase 5)  
> **Gate:** Execution begins only after explicit approval of Phases 1–5. Every stage must pass `npm run lint`, `npm run build`, and its stage-specific verification tests before advancing.

---

## Stage 1 — Project Foundation & Configuration
- **Objectives:** Install approved core dependencies, configure environment variable validation, repair the broken `src/app/page.tsx` baseline, update `site.webmanifest`, and verify clean Next.js 16 build/lint baseline.
- **Files / Modules:**
  - `package.json` (add `@supabase/supabase-js`, `@supabase/ssr`, `@neondatabase/serverless`, `drizzle-orm`, `zod`, `react-hook-form`, `@hookform/resolvers`, `lucide-react`, `sonner`, `server-only`, dev: `drizzle-kit`, `vitest`, `@playwright/test`)
  - `.env.example` (documented template for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)
  - `src/lib/env.ts` (Zod env parser)
  - `src/app/api/health/route.ts`
  - `src/app/page.tsx` (temporary clean placeholder replaced in Stage 2)
  - `public/site.webmanifest` (TOMATO metadata & `#FF312E` theme color)
  - `vitest.config.ts`
- **Dependencies:** None (Stage 1 starting point).
- **Acceptance Criteria:** `npm run lint` and `npm run build` succeed cleanly with Next.js 16 `cacheComponents: true`; `/api/health` returns `200 OK`.
- **Testing Requirements:** Smoke test `env.ts` validation with missing/valid values; verify `next build` passes.

---

## Stage 2 — Design System, Brand Identity & Public Landing Page
- **Objectives:** Establish TOMATO CSS design tokens (`#FF312E`, `#FFFFFA`, `#000103`, `#333138`), reusable UI primitives, public navigation/footer, and the editorial landing page.
- **Files / Modules:**
  - `src/app/globals.css` (Tailwind v4 `@theme inline` tokens, typography scale, focus rings)
  - `src/app/layout.tsx` (TOMATO metadata, favicons, Geist fonts, `Sonner` Toaster)
  - `src/components/ui/` (`Button.tsx`, `Card.tsx`, `Badge.tsx`, `Input.tsx`, `Textarea.tsx`, `Select.tsx`, `Dialog.tsx`, `EmptyState.tsx`, `Skeleton.tsx`, `SimulatedBadge.tsx`)
  - `src/components/layout/PublicHeader.tsx`, `src/components/layout/PublicFooter.tsx`
  - `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx` (replacing root `src/app/page.tsx`)
- **Dependencies:** Stage 1.
- **Acceptance Criteria:** Landing page renders on desktop & mobile with TOMATO palette, accessible contrast, keyboard focus states, and zero console/hydration warnings.
- **Testing Requirements:** `npm run lint`, `npm run build`, responsive visual inspection, keyboard Tab-navigation check.

---

## Stage 3 — Supabase Authentication Integration
- **Objectives:** Configure Supabase SSR clients, Next.js 16 `src/proxy.ts` token refresh, auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`), and PKCE/OAuth callback (`/auth/callback`).
- **Files / Modules:**
  - `src/lib/supabase/browser.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`
  - `src/proxy.ts` (Next.js 16 `proxy()` calling `getClaims()` and optimistic protected-route redirects)
  - `src/app/(auth)/layout.tsx`
  - `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/app/(auth)/forgot-password/page.tsx`, `src/app/(auth)/reset-password/page.tsx`
  - `src/app/auth/callback/route.ts`
  - `src/server/actions/auth.ts`
- **Dependencies:** Stage 1, Stage 2; Supabase project credentials in `.env.local`.
- **Acceptance Criteria:** Users can register, verify email, log in with email/password or Google OAuth (when enabled), reset password, and sign out; session cookies refresh seamlessly across requests.
- **Testing Requirements:** Verify unauthenticated access to `/dashboard` redirects to `/login`; verify `/auth/callback` handles valid and invalid codes safely.

---

## Stage 4 — Neon & Drizzle Database Setup
- **Objectives:** Configure `@neondatabase/serverless` WebSocket `Pool`, Drizzle ORM client, `drizzle.config.ts`, and verify live Neon connectivity.
- **Files / Modules:**
  - `drizzle.config.ts`
  - `src/server/db/index.ts` (`server-only`, `Pool` + `drizzle-orm/neon-serverless`)
  - `src/app/api/health/route.ts` (extend with `SELECT 1` DB check)
- **Dependencies:** Stage 1; Neon `DATABASE_URL` in `.env.local`.
- **Acceptance Criteria:** Server-side `db` executes queries and `db.transaction()` cleanly against Neon; importing `src/server/db` in a Client Component fails build via `server-only`.
- **Testing Requirements:** Integration test verifying `db.transaction()` rollback on thrown error.

---

## Stage 5 — Database Schema, Migrations & Seed Taxonomy
- **Objectives:** Implement all Drizzle schemas, enums, relations, partial unique indexes, and `CHECK` constraints defined in `docs/ERD.md`; generate and apply initial migrations; seed reference `categories` and `skills`.
- **Files / Modules:**
  - `src/server/db/schema/enums.ts`
  - `src/server/db/schema/profiles.ts` (`profiles`, `freelancer_profiles`, `client_profiles`)
  - `src/server/db/schema/taxonomy.ts` (`categories`, `skills`, `freelancer_skills`)
  - `src/server/db/schema/projects.ts` (`projects`, `project_skills`, `project_attachments`, `bookmarks`)
  - `src/server/db/schema/proposals.ts` (`proposals`, `proposal_milestones`)
  - `src/server/db/schema/execution.ts` (`milestones`, `deliverables`, `deliverable_attachments`, `deliverable_reviews`)
  - `src/server/db/schema/ledger.ts` (`simulated_payments`, `reviews`, `notifications`, `project_activity_logs`)
  - `src/server/db/schema/relations.ts`, `src/server/db/schema/index.ts`
  - `drizzle/0000_initial.sql` (generated via `drizzle-kit generate`)
  - `src/server/db/seed.ts` (idempotent categories/skills + optional isolated demo seed script)
- **Dependencies:** Stage 4.
- **Acceptance Criteria:** Migrations apply cleanly to Neon; all unique/check constraints and partial unique indexes exist in Postgres; taxonomy seed populates categories and skills idempotently.
- **Testing Requirements:** Constraint tests verifying partial unique indexes reject duplicate active proposals and dual accepted proposals.

---

## Stage 6 — Registration, Onboarding & Profile Management
- **Objectives:** Implement server-side auth/profile resolver (`src/server/auth.ts`), role-locked onboarding (`/onboarding`), avatar upload to Supabase Storage, profile completion calculator, public `/freelancers/[id]` view, and `/settings/profile` + `/settings/account`.
- **Files / Modules:**
  - `src/server/auth.ts` (`getAuthenticatedContext`, `requireOnboardedRole`, React `cache()`)
  - `src/server/errors.ts`
  - `src/lib/validations/onboarding.ts`, `src/lib/validations/profile.ts`
  - `src/server/services/profile-service.ts`, `src/server/dal/profiles.ts`, `src/server/dal/taxonomy.ts`
  - `src/server/actions/onboarding.ts`, `src/server/actions/profile.ts`, `src/server/actions/storage.ts`
  - `src/app/(onboarding)/onboarding/page.tsx`
  - `src/app/(public)/freelancers/[id]/page.tsx`
  - `src/app/(app)/settings/profile/page.tsx`, `src/app/(app)/settings/account/page.tsx`
- **Dependencies:** Stage 3, Stage 5.
- **Acceptance Criteria:** New users complete role selection once; `profiles.role` cannot be mutated afterwards; profile completion % updates dynamically; avatars upload securely within 2 MB image limit.
- **Testing Requirements:** Unit/integration tests for role immutability, Zod profile validation, and onboarding transaction atomicity.

---

## Stage 7 — Role-Based Application Layouts & Smart Routing
- **Objectives:** Build `(app)` authenticated shell with `<Suspense>` streaming boundaries compatible with `cacheComponents: true`, role-specific sidebar navigation, notification bell popover, `/dashboard` router, and `error.tsx`/`not-found.tsx`/`forbidden.tsx`.
- **Files / Modules:**
  - `src/app/(app)/layout.tsx`
  - `src/app/(app)/dashboard/page.tsx`
  - `src/components/layout/AppShell.tsx`, `src/components/layout/RoleSidebar.tsx`, `src/components/layout/TopBar.tsx`, `src/components/layout/NotificationBell.tsx`
  - `src/app/(app)/error.tsx`, `src/app/(app)/not-found.tsx`, `src/app/(app)/forbidden.tsx`
- **Dependencies:** Stage 6.
- **Acceptance Criteria:** Client users see client navigation; freelancer users see freelancer navigation; cross-role URL access redirects or returns 403 cleanly; `next build` passes Cache Components validation without blocking-route warnings.
- **Testing Requirements:** Route-guard tests verifying client cannot open `/freelancer/dashboard` and freelancer cannot open `/client/dashboard`.

---

## Stage 8 — Client Dashboard
- **Objectives:** Implement client KPI aggregations, pending deliverable review queue, active project progress cards, upcoming milestone deadlines, and empty/loading states.
- **Files / Modules:**
  - `src/server/dal/client-dashboard.ts`
  - `src/app/(app)/client/dashboard/page.tsx`
  - `src/components/domain/client/ClientDashboardView.tsx`
- **Dependencies:** Stage 7.
- **Acceptance Criteria:** Displays accurate server-computed counts and lists scoped exclusively to `caller.profileId`; handles zero-project onboarding empty state cleanly.
- **Testing Requirements:** DAL authorization unit test confirming client A never receives client B's metrics.

---

## Stage 9 — Freelancer Dashboard
- **Objectives:** Implement freelancer KPI aggregations, availability toggle action, profile completion alert, action-required/rejected milestones list, active project cards, and bookmarked preview.
- **Files / Modules:**
  - `src/server/dal/freelancer-dashboard.ts`
  - `src/server/actions/availability.ts`
  - `src/app/(app)/freelancer/dashboard/page.tsx`
  - `src/components/domain/freelancer/FreelancerDashboardView.tsx`
- **Dependencies:** Stage 7.
- **Acceptance Criteria:** Availability updates immediately with toast confirmation; action-required milestones link straight to `/projects/[id]/milestones/[milestoneId]`.
- **Testing Requirements:** Test availability update authorization (clients rejected).

---

## Stage 10 — Project Creation, Editing & Marketplace Discovery
- **Objectives:** Implement client project publishing/editing/closing (`draft`, `open`, `closed`), optional private project attachments, public/freelancer `/projects` search with filters/sorting/pagination, project detail `/projects/[id]`, and freelancer `/freelancer/bookmarks`.
- **Files / Modules:**
  - `src/lib/validations/project.ts`
  - `src/server/dal/projects.ts`, `src/server/services/project-service.ts`, `src/server/actions/projects.ts`, `src/server/actions/bookmarks.ts`
  - `src/app/(app)/client/projects/page.tsx`, `src/app/(app)/client/projects/new/page.tsx`, `src/app/(app)/client/projects/[id]/edit/page.tsx`
  - `src/app/(public)/projects/page.tsx`, `src/app/(public)/projects/[id]/page.tsx`
  - `src/app/(app)/freelancer/bookmarks/page.tsx`
  - `src/components/domain/projects/` (`ProjectForm.tsx`, `ProjectFilters.tsx`, `ProjectCard.tsx`, `BookmarkToggle.tsx`)
- **Dependencies:** Stage 7, Stage 8, Stage 9.
- **Acceptance Criteria:** Only clients can publish/edit/close owned projects; editing is blocked once `in_progress`; search/filter/sort/pagination work via URL `searchParams`; `draft` projects return 404 to non-owners.
- **Testing Requirements:** Ownership tests, budget `min <= max` validation tests, search/filter query tests.

---

## Stage 11 — Proposal Submission & Freelancer Tracking
- **Objectives:** Implement freelancer proposal submission with dynamic proposed milestone breakdown (`/projects/[id]/apply`), proposal withdrawal, and `/freelancer/proposals` tracker.
- **Files / Modules:**
  - `src/lib/validations/proposal.ts`
  - `src/server/dal/proposals.ts`, `src/server/services/proposal-service.ts`, `src/server/actions/proposals.ts`
  - `src/app/(app)/projects/[id]/apply/page.tsx`
  - `src/app/(app)/freelancer/proposals/page.tsx`
  - `src/components/domain/proposals/` (`ProposalForm.tsx`, `ProposalMilestoneBuilder.tsx`, `ProposalTrackerCard.tsx`)
- **Dependencies:** Stage 10.
- **Acceptance Criteria:** Only freelancers can submit proposals on `open` projects; milestone breakdown total equals `proposed_price_cents`; duplicate active submissions are blocked at both service and DB constraint levels; client receives `proposal_received` notification.
- **Testing Requirements:** Duplicate proposal prevention test, milestone-sum mismatch test, non-open project rejection test.

---

## Stage 12 — Proposal Evaluation, Acceptance & Project Assignment
- **Objectives:** Implement client proposal comparison view (`/client/projects/[id]/proposals`), individual rejection, and atomic proposal acceptance (assigning freelancer, rejecting competing proposals, creating sequential agreed milestones, logging activity, and notifying participants).
- **Files / Modules:**
  - `src/server/services/proposal-acceptance-service.ts`
  - `src/app/(app)/client/projects/[id]/proposals/page.tsx`
  - `src/app/(app)/freelancer/projects/page.tsx`
  - `src/components/domain/proposals/ProposalReviewCard.tsx`, `AcceptProposalDialog.tsx`
- **Dependencies:** Stage 11.
- **Acceptance Criteria:** Non-owners receive 403/404; concurrent accept requests cannot accept two proposals; competing pending proposals transition to `rejected`; `milestones` rows are created in the same transaction.
- **Testing Requirements:** Concurrency / double-acceptance test, cross-client ownership test, competing proposal auto-rejection verification.

---

## Stage 13 — Milestone Workspace & Dependency Management
- **Objectives:** Implement `/projects/[id]/workspace` participant view, milestone timeline with progress bars, deadline indicators, dependency lock visualization, and client milestone add/edit/delete for `pending` milestones.
- **Files / Modules:**
  - `src/lib/validations/milestone.ts`
  - `src/server/dal/milestones.ts`, `src/server/services/milestone-service.ts`, `src/server/actions/milestones.ts`
  - `src/app/(app)/projects/[id]/workspace/page.tsx`
  - `src/components/domain/milestones/` (`MilestoneTimeline.tsx`, `MilestoneFormDialog.tsx`, `ProjectProgressHeader.tsx`)
- **Dependencies:** Stage 12.
- **Acceptance Criteria:** Only project owner and assigned freelancer can view `/workspace`; only owner can create/edit `pending` milestones; dependency validation prevents cycles or out-of-order references.
- **Testing Requirements:** Non-participant access test, immutable approved/submitted milestone edit rejection test.

---

## Stage 14 — Deliverable Submission, Private Storage & Review Loop
- **Objectives:** Implement `/projects/[id]/milestones/[milestoneId]` workbench, signed private file upload/download (`/api/deliverables/[deliverableId]/files/[fileId]`), freelancer submission/resubmission preserving `v1, v2...` history, and client approval/rejection with feedback.
- **Files / Modules:**
  - `src/lib/validations/deliverable.ts`
  - `src/server/services/deliverable-service.ts`, `src/server/actions/deliverables.ts`
  - `src/app/api/deliverables/[deliverableId]/files/[fileId]/route.ts`
  - `src/app/(app)/projects/[id]/milestones/[milestoneId]/page.tsx`
  - `src/components/domain/deliverables/` (`DeliverableSubmissionForm.tsx`, `DeliverableReviewPanel.tsx`, `DeliverableHistoryTimeline.tsx`)
- **Dependencies:** Stage 13.
- **Acceptance Criteria:** Predecessor milestone must be `approved` before submission; rejection preserves `v1` + feedback and sets milestone to `rejected`; resubmission creates `v2` (`pending_review`); private files are inaccessible to non-participants.
- **Testing Requirements:** Dependency gate test, rejection -> resubmission history test, unauthorized file download test, double-review conflict test.

---

## Stage 15 — Simulated Payments, Project History & Reviews
- **Objectives:** Wire atomic `simulated_payments` creation into milestone approval, auto-complete projects when all milestones are approved, implement `/projects/[id]/history`, `/client/payments`, `/freelancer/payments`, and post-completion client reviews (`reviews`).
- **Files / Modules:**
  - `src/lib/validations/review.ts`
  - `src/server/dal/payments.ts`, `src/server/services/review-service.ts`, `src/server/actions/reviews.ts`
  - `src/app/(app)/projects/[id]/history/page.tsx`
  - `src/app/(app)/client/payments/page.tsx`, `src/app/(app)/freelancer/payments/page.tsx`
  - `src/components/domain/payments/SimulatedPaymentsTable.tsx`, `src/components/domain/reviews/ProjectReviewForm.tsx`
- **Dependencies:** Stage 14.
- **Acceptance Criteria:** Every milestone approval produces exactly one `released_simulated` record labeled **"Simulated"**; approving final milestone sets project to `completed`; client can submit one review updating freelancer's `rating_avg`.
- **Testing Requirements:** Duplicate simulated payment prevention test, project auto-completion test, review-before-completion rejection test.

---

## Stage 16 — Notifications Inbox & Activity History Polish
- **Objectives:** Implement `/notifications` full inbox with pagination and mark-read actions, top-bar unread indicator polling/refresh, and complete `project_activity_logs` formatting across workspace and history views.
- **Files / Modules:**
  - `src/server/dal/notifications.ts`, `src/server/actions/notifications.ts`
  - `src/app/(app)/notifications/page.tsx`
  - `src/components/domain/activity/ActivityTimeline.tsx`
- **Dependencies:** Stage 15.
- **Acceptance Criteria:** Users only see and mark read their own notifications; clicking a notification navigates directly to the relevant proposal or milestone workbench.
- **Testing Requirements:** IDOR test ensuring user A cannot mark user B's notifications as read.

---

## Stage 17 — Comprehensive Security & End-to-End Verification
- **Objectives:** Write and run automated Vitest domain/service tests and Playwright E2E tests covering the full TOMATO lifecycle and negative security scenarios.
- **Files / Modules:**
  - `tests/unit/` (Zod schemas, state transition guards, profile completion calculator)
  - `tests/integration/` (Proposal acceptance race, milestone dependency enforcement, deliverable rejection/resubmission, simulated payment creation, authorization guards)
  - `tests/e2e/marketplace-lifecycle.spec.ts` (Client publishes -> Freelancer applies -> Client accepts -> Freelancer submits -> Client rejects -> Freelancer resubmits -> Client approves -> Simulated payment & project completion -> Client review)
- **Dependencies:** Stage 16.
- **Acceptance Criteria:** All unit, integration, and E2E suites pass; all 12 security checklist items in Prompt Section 11 verified.
- **Testing Requirements:** Full `vitest run`, `playwright test`, `npm run lint`, `npm run build`.

---

## Stage 18 — Final UI Polish, Accessibility & Deployment Preparation
- **Objectives:** Audit responsive breakpoints, keyboard navigation, color contrast, metadata/OpenGraph tags, CSP/security headers in `next.config.ts`, isolated demo seed verification, and production deployment checklist (`README.md`).
- **Files / Modules:**
  - `next.config.ts` (security headers & Supabase Storage `images.remotePatterns`)
  - `README.md` (setup, env vars, migration, seed, and test commands)
- **Dependencies:** Stage 17.
- **Acceptance Criteria:** Zero lint errors, zero TypeScript errors, clean production `npm run build`, verified deployment readiness.
- **Testing Requirements:** Final `npm run lint && npm run build && npx vitest run` after last edit.
