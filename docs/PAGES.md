# TOMATO — Complete Page & Route Inventory

> **Status:** Route & UI Architecture Document (Phase 3)  
> **Framework:** Next.js 16.5.1 App Router (`cacheComponents: true` with `<Suspense>` streaming boundaries for dynamic user data)

---

## 1. Layout & Navigation Architecture

### 1.1 Route Group Layouts
1. **`(public)` Layout:** Editorial marketing & discovery header (TOMATO logo, Browse Projects, How It Works, Sign In / Get Started or Role Dashboard pill inside `<Suspense>`) + clean footer with simulated-platform academic notice.
2. **`(auth)` Layout:** Centered minimal split/card shell on `#FFFFFA` Warm White canvas with `#000103` editorial headline, TOMATO mark, and back-to-home link.
3. **`(onboarding)` Layout:** Step-focused header (TOMATO mark, progress bar, Sign Out button) without full dashboard navigation until onboarding completes.
4. **`(app)` Authenticated Shell Layout:**
   - **Left Sidebar (Desktop) / Slide-over Drawer (Mobile):** Role-specific navigation links, primary CTA button (`Post a Project` for clients; `Browse Projects` for freelancers), and profile completion meter (when `< 100%`).
   - **Top Utility Bar:** Breadcrumb/page title, Notification Bell popover (unread badge + latest 5 notifications), Simulated Ledger reminder pill, and User Menu (Avatar, Role badge, Settings, Sign Out).
   - **Suspense Strategy:** Static shell chrome renders immediately; user session, unread counts, and page data stream inside `<Suspense fallback={<DashboardSkeleton />}>`.

### 1.2 Role-Based Navigation Trees

**Client Navigation:**
- `Dashboard` (`/client/dashboard`)
- `My Projects` (`/client/projects`)
- `Post a Project` (`/client/projects/new`)
- `Simulated Payments` (`/client/payments`)
- `Notifications` (`/notifications`)
- `Profile & Settings` (`/settings/profile`)

**Freelancer Navigation:**
- `Dashboard` (`/freelancer/dashboard`)
- `Browse Projects` (`/projects`)
- `My Proposals` (`/freelancer/proposals`)
- `Active Projects` (`/freelancer/projects`)
- `Saved Projects` (`/freelancer/bookmarks`)
- `Simulated Payouts` (`/freelancer/payments`)
- `Notifications` (`/notifications`)
- `Profile & Settings` (`/settings/profile`)

---

## 2. Page & Route Inventory (By Section)

### 2.1 Public Pages

| Property | `/` (Landing Page) |
|---|---|
| **Access Level** | Public |
| **User Role** | Any (Visitor, Client, Freelancer) |
| **Primary Purpose** | Introduce TOMATO's value proposition, milestone-driven workflow, curated categories, and marketplace trust signals. |
| **UI Components** | `HeroSection`, `RoleSplitCards` (Client vs. Freelancer flow), `CategoryGrid` (cached), `FeaturedProjectsPreview` (cached), `MilestoneWorkflowDiagram`, `PublicFooter`. |
| **Data Required** | Top categories with open project counts (`"use cache"`), 4–6 latest open sample/live projects (`"use cache"`), optional auth session inside `<Suspense>` for header CTA. |
| **Available Actions** | Navigate to `/register`, `/projects`, or `/dashboard` if signed in; filter by category link. |
| **States** | *Loading:* Instant static shell + subtle skeleton only on header auth pill. *Empty:* Fallback editorial showcase if no open projects exist yet. *Error:* Route `error.tsx` retry. |

---

### 2.2 Authentication Pages

| Route | Access | Role | Purpose | Key Components | Data Required | Actions | States |
|---|---|---|---|---|---|---|---|
| `/login` | Public (guest preferred) | Unauthenticated (redirects to `/dashboard` if signed in) | Email/password & optional Google OAuth sign-in | `AuthCard`, `LoginForm`, `OAuthButtons` | `?next=` searchParam | Submit credentials, trigger Google OAuth, navigate to `/forgot-password` or `/register` | Inline validation errors, invalid credentials banner, loading spinner on submit |
| `/register` | Public (guest preferred) | Unauthenticated | Create Supabase Auth account & trigger email verification | `AuthCard`, `RegisterForm`, `OAuthButtons` | None | Register via email/password or Google OAuth | Email-already-exists feedback, verification-sent confirmation panel, loading state |
| `/forgot-password` | Public | Any | Request Supabase password reset email | `AuthCard`, `ForgotPasswordForm` | None | Send reset email | Generic success state ("If an account exists, a reset link was sent") to prevent email enumeration |
| `/reset-password` | Semi-protected (recovery session) | Authenticated via recovery token | Set new password after email link redirect | `AuthCard`, `ResetPasswordForm` | Active Supabase recovery session | Update password via Supabase Auth | Expired/invalid link error state with link back to `/forgot-password` |
| `/auth/callback` | Public Route Handler | Any | Exchange Supabase PKCE/OAuth/verification `code` for session cookies | N/A (Route Handler) | `code`, `next` query params | Exchange code, check Neon `profiles` existence, redirect to `/onboarding` or `/dashboard` | Redirect to `/login?error=auth_callback_failed` on invalid/expired code |

---

### 2.3 Onboarding Pages

| Property | `/onboarding` |
|---|---|
| **Access Level** | Authenticated (`onboarding_completed = false` only; completed users redirect to `/dashboard`) |
| **User Role** | Newly registered user |
| **Primary Purpose** | Lock in irreversible account role (`client` or `freelancer`) and collect role-specific profile setup. |
| **UI Components** | `RoleSelectorCards` (Client vs. Freelancer), `FreelancerOnboardingForm` (full name, headline, bio, skills multi-select, experience level, hourly/project rate, portfolio URL, avatar uploader), `ClientOnboardingForm` (full name, company name optional, description, website URL, avatar uploader). |
| **Data Required** | Authenticated Supabase user email/metadata; cached `skills` catalog for freelancer skill tagging. |
| **Available Actions** | Choose role, upload avatar (`avatars` bucket), submit onboarding form (creates `profiles` + role profile in Neon transaction). |
| **States** | *Loading:* Skeleton over form while verifying session/skills. *Error:* Field-level Zod messages, avatar upload size/type validation toast. |

---

### 2.4 Client Dashboard Pages

| Property | `/client/dashboard` |
|---|---|
| **Access Level** | Authenticated + Onboarded |
| **User Role** | `client` only |
| **Primary Purpose** | Central command view of published projects, incoming proposals awaiting review, deliverables pending client approval, upcoming milestone deadlines, and simulated spend summary. |
| **UI Components** | `KpiSummaryStrip` (Active Projects, Pending Proposals, Pending Deliverable Reviews, Total Released Simulated), `PendingReviewsList`, `ActiveProjectsProgressGrid`, `UpcomingDeadlinesWidget`, `RecentNotificationsCard`. |
| **Data Required** | Aggregated client project metrics, top pending deliverables, active projects with milestone completion ratios, recent notifications. |
| **Available Actions** | Jump to proposal review, jump to deliverable approval, publish new project (`/client/projects/new`). |
| **States** | *Loading:* KPI cards & list skeletons. *Empty:* Guided onboarding card ("Publish your first project to start receiving proposals"). *Error:* Section-level retry. |

| Property | `/client/payments` |
|---|---|
| **Access Level** | Authenticated + Onboarded |
| **User Role** | `client` only |
| **Primary Purpose** | View all simulated payment records across the client's projects with explicit academic/simulated disclaimer banner. |
| **UI Components** | `SimulatedDisclaimerBanner`, `PaymentSummaryCards`, `SimulatedPaymentsTable` (Reference ID, Project, Milestone, Freelancer, Amount, Status `Pending` / `Released (Simulated)` / `Cancelled`, Timestamp), status & project filter bar. |
| **Data Required** | Paginated `simulated_payments` where `client_id = caller.profileId` + summary totals. |
| **Available Actions** | Filter by status/project, navigate to project history (`/projects/[id]/history`). |
| **States** | *Loading:* Table row skeletons. *Empty:* "No simulated payment records yet — records are generated when you approve milestones." *Error:* Error card with retry. |

---

### 2.5 Freelancer Dashboard Pages

| Property | `/freelancer/dashboard` |
|---|---|
| **Access Level** | Authenticated + Onboarded |
| **User Role** | `freelancer` only |
| **Primary Purpose** | Central workspace showing active assigned projects, pending proposals, milestone deadlines, rejected deliverables needing revision, availability toggle, profile completion meter, and simulated earnings summary. |
| **UI Components** | `AvailabilityTogglePill`, `ProfileCompletionBanner`, `KpiSummaryStrip` (Active Projects, Pending Proposals, Milestones Ready/Rejected, Simulated Earnings), `ActionRequiredMilestones`, `ActiveProjectsGrid`, `BookmarkedProjectsPreview`. |
| **Data Required** | Freelancer profile completion %, availability status, active projects, pending/rejected milestones, proposal counts, simulated earnings totals. |
| **Available Actions** | Toggle availability (`available`/`busy`/`unavailable`), navigate to deliverable submission, browse projects (`/projects`), update profile. |
| **States** | *Loading:* Skeleton grid. *Empty:* Prompt to browse open projects and submit a first proposal. *Error:* Retry boundary. |

| Property | `/freelancer/bookmarks` |
|---|---|
| **Access Level** | Authenticated + Onboarded |
| **User Role** | `freelancer` only |
| **Primary Purpose** | Manage saved/bookmarked projects for later proposal submission. |
| **UI Components** | `ProjectCard` list with bookmark toggle & current project status badge (`open`, `in_progress`, `closed`). |
| **Data Required** | Bookmarked `projects` joined with `categories`, `skills`, and whether freelancer already applied. |
| **Available Actions** | Remove bookmark, open project detail (`/projects/[id]`). |
| **States** | *Loading:* Card skeletons. *Empty:* "No saved projects yet" + CTA to `/projects`. |

| Property | `/freelancer/payments` |
|---|---|
| **Access Level** | Authenticated + Onboarded |
| **User Role** | `freelancer` only |
| **Primary Purpose** | Track simulated payouts earned from approved milestones. |
| **UI Components** | `SimulatedDisclaimerBanner`, `EarningsSummaryStrip`, `SimulatedPaymentsTable` (Reference ID, Project, Client, Milestone, Amount, Status, Released Timestamp). |
| **Data Required** | Paginated `simulated_payments` where `freelancer_id = caller.profileId`. |
| **Available Actions** | Filter by status/project, open `/projects/[id]/history`. |
| **States** | *Loading:* Table skeleton. *Empty:* "Complete and get a milestone approved to generate your first simulated payout record." |

---

### 2.6 Project Discovery Pages

| Property | `/projects` |
|---|---|
| **Access Level** | Public (enhanced actions when signed in as `freelancer`) |
| **User Role** | Any |
| **Primary Purpose** | Search, filter, sort, and paginate open marketplace projects. |
| **UI Components** | `SearchToolbar`, `ProjectFilterSidebar` (Category, Skills multi-select, Budget Type, Min/Max Budget, Status filter defaulting to `open`, Sort selector: Newest, Budget High-Low, Deadline Soonest), `ProjectDiscoveryCard`, `BookmarkButton` (freelancer only), `PaginationControls`. |
| **Data Required** | URL `searchParams` (`q`, `category`, `skills`, `budgetType`, `min`, `max`, `status`, `sort`, `page`), cached `categories` & `skills`, paginated Neon `projects` query, freelancer's bookmarked project IDs if signed in. |
| **Available Actions** | Apply/clear filters, paginate, bookmark (freelancer), open project details (`/projects/[id]`). |
| **States** | *Loading:* Filter shell + card grid skeletons. *Empty:* "No projects match your filters" + "Reset filters" button. *Error:* Retry boundary. |

| Property | `/projects/[id]` |
|---|---|
| **Access Level** | Public for `open` / `completed` overview; Restricted for `draft` / private participant details |
| **User Role** | Any (tailored CTA per role) |
| **Primary Purpose** | Present full project brief, required skills, budget, deadline, client summary, optional attachments, and role-contextual next action (Freelancer: submit/view proposal or bookmark; Owner: manage proposals/edit/open workspace; Assigned Freelancer: open workspace). |
| **UI Components** | `ProjectHeader`, `BudgetDeadlineBar`, `SkillTags`, `ClientSummaryCard`, `AttachmentsList`, `ProposalSubmissionDrawer` / link to `/projects/[id]/apply`, `ParticipantWorkspaceBanner`. |
| **Data Required** | Project record, category, skills, attachments (if open or participant), caller's existing proposal (if freelancer), proposal count. |
| **Available Actions** | Submit proposal (freelancer on `open` project), withdraw pending proposal, bookmark project, jump to `/client/projects/[id]/proposals` or `/projects/[id]/workspace`. |
| **States** | *Loading:* Detail page skeleton. *Not Found:* `not-found.tsx` if ID invalid or `draft` viewed by non-owner. *Error:* Error boundary. |

---

### 2.7 Project Management Pages

| Route | Access | Role | Purpose | Key Components | Data Required | Actions | States |
|---|---|---|---|---|---|---|---|
| `/client/projects` | Authenticated | `client` | Manage all client-owned projects across `draft`, `open`, `in_progress`, `completed`, `closed` | `StatusTabs`, `ClientProjectTable` / Cards, Proposal counts, Milestone progress bars | Client's projects with proposal & milestone aggregates | Filter by status, publish draft, close open project, open proposals or workspace | Empty state per tab, loading skeleton |
| `/client/projects/new` | Authenticated | `client` | Create a new project (save as `draft` or publish as `open`) | `ProjectForm` (React Hook Form + Zod), `SkillMultiSelect`, `AttachmentUploader` | Cached `categories` & `skills` | Save draft, publish project, upload optional attachments | Field errors, upload validation feedback, submit disabled while pending |
| `/client/projects/[id]/edit` | Authenticated + Owner | `client` | Edit project details while status is `draft` or `open` (blocked once `in_progress`+) | `ProjectForm` pre-populated, `CloseProjectDialog` | Project + skills + attachments + categories/skills | Update fields, publish draft, close project | Locked banner if `in_progress`/`completed`, 403/404 for non-owners |
| `/freelancer/projects` | Authenticated | `freelancer` | View assigned `in_progress` and `completed` projects | `FreelancerProjectCard`, `NextMilestoneBadge`, progress bar | Projects where `assigned_freelancer_id = caller` | Open `/projects/[id]/workspace` or `/projects/[id]/history` | Empty state with CTA to `/freelancer/proposals` or `/projects` |

---

### 2.8 Proposal Management Pages

| Route | Access | Role | Purpose | Key Components | Data Required | Actions | States |
|---|---|---|---|---|---|---|---|
| `/projects/[id]/apply` | Authenticated | `freelancer` | Submit a structured proposal with proposed milestone breakdown for an `open` project | `ProjectSummarySidebar`, `ProposalForm` (cover letter, price, estimated duration, dynamic `ProposalMilestoneBuilder`) | Open project details; check if freelancer already has active proposal | Add/remove/reorder proposed milestones, submit proposal | Blocked/redirect state if already applied or project not `open`; milestone sum warning/validation |
| `/freelancer/proposals` | Authenticated | `freelancer` | Track all proposals (`pending`, `accepted`, `rejected`, `withdrawn`) | `ProposalStatusTabs`, `ProposalTrackerCard`, `WithdrawProposalButton` | Freelancer's proposals + project summaries + proposed milestones | Filter by status, withdraw `pending` proposal, open workspace if `accepted` | Empty state per status, optimistic/confirmed withdrawal dialog |
| `/client/projects/[id]/proposals` | Authenticated + Owner | `client` | Evaluate incoming proposals for a project, compare milestone plans, reject or atomically accept one | `ProjectHeaderStrip`, `ProposalComparisonList`, `ProposalDetailModal`, `AcceptProposalConfirmDialog`, `RejectProposalButton` | Project (owner verified) + all proposals with freelancer profile, rating, skills, and `proposal_milestones` | Inspect freelancer profile, reject proposal, accept winning proposal (locks project & creates milestones) | Empty state ("No proposals received yet"), disabled accept/reject controls once project is `in_progress` |

---

### 2.9 Milestone Pages

| Property | `/projects/[id]/workspace` |
|---|---|
| **Access Level** | Authenticated + Project Participant (`project.client_id` OR `project.assigned_freelancer_id`) |
| **User Role** | Project Owner (`client`) or Assigned Freelancer (`freelancer`) |
| **Primary Purpose** | Unified execution workspace showing overall project progress, deadline indicators, sequential milestone timeline, dependency locks, pending reviews, and milestone creation/editing (client, within rules). |
| **UI Components** | `WorkspaceHeader`, `OverallProgressBar`, `DeadlineIndicators`, `MilestoneTimelineList` (status badges, dependency lock indicator, agreed amount, deadline), `CreateMilestoneDialog` / `EditMilestoneDialog` (client only for `pending` milestones), `CompleteReviewCard` (client post-completion rating form), `ActivityTimelinePanel`. |
| **Data Required** | Project details, ordered `milestones` with dependency status & latest deliverable summary, `project_activity_logs`, existing `reviews` record. |
| **Available Actions** | Client: add/edit pending milestones (when allowed), open milestone review; Freelancer: navigate to deliverable submission on unlocked (`pending`/`rejected`) milestones; Both: view `/projects/[id]/history`. |
| **States** | *Loading:* Timeline skeleton. *Empty:* Milestone setup prompt if none exist. *Forbidden:* 403 for non-participants. |

| Property | `/projects/[id]/history` |
|---|---|
| **Access Level** | Authenticated + Project Participant |
| **User Role** | Project Owner (`client`) or Assigned Freelancer (`freelancer`) |
| **Primary Purpose** | Dedicated historical ledger of completed milestones, deliverable version decisions, audit activity log, and simulated payment records for the project. |
| **UI Components** | `SimulatedDisclaimerBanner`, `ProjectCompletionSummary`, `CompletedMilestonesAccordion` (showing all versions & review feedback), `ProjectSimulatedPaymentsTable`, `FullActivityLogFeed`. |
| **Data Required** | Project, all milestones + deliverables + deliverable_reviews, `simulated_payments` for project, `project_activity_logs`, `reviews`. |
| **Available Actions** | Download deliverable attachments via authorized signed URL route, inspect review feedback. |
| **States** | *Loading:* Ledger skeleton. *Empty:* "No completed milestones or simulated payments recorded on this project yet." |

---

### 2.10 Deliverable & Review Pages

| Property | `/projects/[id]/milestones/[milestoneId]` |
|---|---|
| **Access Level** | Authenticated + Project Participant |
| **User Role** | Assigned Freelancer (submit/resubmit) or Project Owner (review/approve/reject) |
| **Primary Purpose** | Dedicated milestone workbench: displays milestone requirements, dependency status, full versioned deliverable history (v1, v2, ...), client review feedback, and either the Deliverable Submission Form (freelancer) or Deliverable Review Panel (client). |
| **UI Components** | `MilestoneSpecCard`, `DependencyStatusAlert` (explains if locked by predecessor), `DeliverableSubmissionForm` (description, notes, private file upload, external links), `DeliverableReviewPanel` (Approve / Reject buttons + required feedback textarea), `DeliverableHistoryTimeline` (preserved past versions + client decisions). |
| **Data Required** | Milestone + predecessor milestone status, all `deliverables` ordered by `version_number DESC`, `deliverable_attachments`, `deliverable_reviews`, project ownership/assignment. |
| **Available Actions** | Freelancer: submit v1 or resubmit vN+1 after rejection (only when predecessor is `approved` and no version is `pending_review`); Client: approve or reject `pending_review` deliverable; Both: download private deliverable files via `/api/deliverables/[deliverableId]/files/[fileId]`. |
| **States** | *Loading:* Workbench skeleton. *Locked:* Clear banner ("Locked until Milestone #X is approved"). *Pending Review:* Freelancer sees read-only "Awaiting client review" banner; Client sees action form. *Error:* Validation/state-transition error banners. |

---

### 2.11 Profile Pages

| Property | `/freelancers/[id]` |
|---|---|
| **Access Level** | Public |
| **User Role** | Any |
| **Primary Purpose** | Public portfolio & trust profile for a freelancer, showcasing bio, skills, rates, availability badge, completed projects count, and verified client reviews. |
| **UI Components** | `FreelancerProfileHero`, `AvailabilityBadge`, `SkillChipList`, `RateAndExperienceCard`, `PortfolioLinkButton`, `ClientReviewsList`. |
| **Data Required** | `profiles` + `freelancer_profiles` + `skills` + `reviews` (with reviewer client name/company and project title). |
| **Available Actions** | Navigate to portfolio URL, invite/return to project proposals (if client). |
| **States** | *Loading:* Profile skeleton. *Not Found:* 404 if profile doesn't exist or is not a freelancer. |

---

### 2.12 Settings Pages

| Route | Access | Role | Purpose | Key Components | Data Required | Actions | States |
|---|---|---|---|---|---|---|---|
| `/settings/profile` | Authenticated + Onboarded | `client` or `freelancer` | Edit role-specific profile details, avatar, skills, availability, rates | `ProfileCompletionMeter`, `AvatarUploadField`, `EditFreelancerProfileForm` or `EditClientProfileForm` | Current profile + role extension + cached `skills` | Update profile fields, upload/replace avatar | Saved toast, field validation errors |
| `/settings/account` | Authenticated | `client` or `freelancer` | View verified email, role badge (read-only/immutable), change password, sign out | `AccountOverviewCard` (shows immutable role notice), `ChangePasswordForm`, `SignOutButton` | Supabase Auth user + Neon profile metadata | Update password via Supabase Auth, sign out | Confirmation toast, password policy validation |

---

### 2.13 Shared Utility Pages

| Route | Access | Role | Purpose | Key Components | Data Required | Actions | States |
|---|---|---|---|---|---|---|---|
| `/dashboard` | Authenticated | Any | Smart server-side role router (`onboarding_completed = false` -> `/onboarding`, `client` -> `/client/dashboard`, `freelancer` -> `/freelancer/dashboard`) | Minimal server redirect (with fallback loading UI) | Auth user + Neon `profiles` | Redirect | Redirects cleanly without flicker |
| `/notifications` | Authenticated + Onboarded | `client` or `freelancer` | Full paginated inbox of system notifications | `NotificationsFilterBar` (All / Unread), `NotificationRowList`, `MarkAllReadButton` | Paginated `notifications` for `caller.profileId` | Mark single/all as read, click `action_url` to jump to proposal/milestone | Empty state ("You're all caught up"), loading skeleton |
| `not-found.tsx` / `error.tsx` / `forbidden.tsx` | Any | Any | Graceful 404, 403, and unexpected error recovery screens | `StatusIllustratedCard`, `BackToDashboardButton`, `RetryButton` | None | Navigate home/dashboard or reset error boundary | Clear actionable copy |
