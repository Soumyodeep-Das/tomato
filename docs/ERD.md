# TOMATO — Entity Relationship Diagram & Database Design

> **Status:** Database Architecture Document (Phase 2)  
> **Database Engine:** Neon PostgreSQL (via `@neondatabase/serverless` `Pool` + `drizzle-orm/neon-serverless`)  
> **Note:** All tables live exclusively in Neon PostgreSQL. Supabase Auth holds user credentials and issues the canonical `supabase_user_id` UUID referenced by `profiles`.

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    profiles ||--o| freelancer_profiles : "1:1 (when role=freelancer)"
    profiles ||--o| client_profiles : "1:1 (when role=client)"
    profiles ||--o{ notifications : "receives"
    profiles ||--o{ project_activity_logs : "performs"

    categories ||--o{ projects : "classifies"
    skills ||--o{ freelancer_skills : "tagged in"
    freelancer_profiles ||--o{ freelancer_skills : "has"
    skills ||--o{ project_skills : "required by"
    projects ||--o{ project_skills : "requires"

    client_profiles ||--o{ projects : "owns"
    freelancer_profiles ||--o{ projects : "assigned to (accepted)"
    projects ||--o{ project_attachments : "has optional"
    projects ||--o{ bookmarks : "bookmarked in"
    freelancer_profiles ||--o{ bookmarks : "saves"

    projects ||--o{ proposals : "receives"
    freelancer_profiles ||--o{ proposals : "submits"
    proposals ||--o{ proposal_milestones : "proposes"

    projects ||--o{ milestones : "structured into"
    milestones o|--o| milestones : "depends on (predecessor)"
    milestones ||--o{ deliverables : "receives versioned"
    freelancer_profiles ||--o{ deliverables : "submits"
    deliverables ||--o{ deliverable_attachments : "contains files"
    deliverables ||--o| deliverable_reviews : "reviewed once"
    client_profiles ||--o{ deliverable_reviews : "decides"

    milestones ||--o| simulated_payments : "generates 1:1 on approval"
    projects ||--o{ simulated_payments : "tracks"
    client_profiles ||--o{ simulated_payments : "payer (simulated)"
    freelancer_profiles ||--o{ simulated_payments : "payee (simulated)"

    projects ||--o| reviews : "receives on completion"
    client_profiles ||--o{ reviews : "writes"
    freelancer_profiles ||--o{ reviews : "rated in"
    projects ||--o{ project_activity_logs : "records audit trail"
```

---

## 2. PostgreSQL Enum Types

| Enum Name | Values | Usage |
|---|---|---|
| `user_role` | `'client'`, `'freelancer'` | `profiles.role` |
| `experience_level` | `'entry'`, `'intermediate'`, `'expert'` | `freelancer_profiles.experience_level` |
| `availability_status` | `'available'`, `'busy'`, `'unavailable'` | `freelancer_profiles.availability_status` |
| `budget_type` | `'fixed'`, `'hourly'` | `projects.budget_type` |
| `project_status` | `'draft'`, `'open'`, `'in_progress'`, `'completed'`, `'closed'` | `projects.status` |
| `proposal_status` | `'pending'`, `'accepted'`, `'rejected'`, `'withdrawn'` | `proposals.status` |
| `milestone_status` | `'pending'`, `'submitted'`, `'approved'`, `'rejected'` | `milestones.status` |
| `deliverable_status` | `'pending_review'`, `'approved'`, `'rejected'` | `deliverables.status` |
| `review_decision` | `'approved'`, `'rejected'` | `deliverable_reviews.decision` |
| `simulated_payment_status` | `'pending'`, `'released_simulated'`, `'cancelled'` | `simulated_payments.status` |
| `notification_type` | `'proposal_received'`, `'proposal_accepted'`, `'proposal_rejected'`, `'deliverable_submitted'`, `'deliverable_approved'`, `'deliverable_rejected'`, `'simulated_payment_released'`, `'project_completed'`, `'review_received'` | `notifications.type` |

---

## 3. Table Specifications

### 3.1 `profiles`
Links Supabase Auth identities 1:1 to Neon application accounts.

| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | Internal canonical profile ID |
| `supabase_user_id` | `uuid` | `UNIQUE, NOT NULL` | External Supabase Auth `auth.users.id` |
| `email` | `text` | `NOT NULL` | Synced from Supabase Auth |
| `full_name` | `text` | `NOT NULL` | Display name |
| `role` | `user_role` | `NOT NULL` | Immutable after onboarding |
| `avatar_path` | `text` | `NULL` | Supabase Storage object path (`avatars/...`) |
| `onboarding_completed` | `boolean` | `NOT NULL, DEFAULT false` | Guards dashboard access |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Indexes:** `idx_profiles_supabase_user_id` (unique), `idx_profiles_role`.

---

### 3.2 `freelancer_profiles`
Extension table (1:1) for users with `role = 'freelancer'`.

| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `profile_id` | `uuid` | `PK, FK -> profiles.id ON DELETE CASCADE` | Shared PK enforces 1:1 |
| `headline` | `text` | `NOT NULL` | e.g., "Full-Stack TypeScript Engineer" |
| `bio` | `text` | `NOT NULL` | Professional biography |
| `experience_level` | `experience_level` | `NOT NULL, DEFAULT 'intermediate'` | |
| `hourly_rate_cents` | `integer` | `NULL, CHECK (hourly_rate_cents > 0)` | Optional hourly rate in USD cents |
| `project_rate_cents` | `integer` | `NULL, CHECK (project_rate_cents > 0)` | Optional starting project rate in cents |
| `portfolio_url` | `text` | `NULL` | Validated HTTP/HTTPS URL |
| `availability_status` | `availability_status` | `NOT NULL, DEFAULT 'available'` | Marketplace signal |
| `rating_avg` | `numeric(3,2)` | `NOT NULL, DEFAULT 0.00` | Denormalized from `reviews` |
| `reviews_count` | `integer` | `NOT NULL, DEFAULT 0` | Denormalized count |
| `completed_projects_count` | `integer` | `NOT NULL, DEFAULT 0` | Denormalized count |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Indexes:** `idx_freelancer_availability` (`availability_status`), `idx_freelancer_experience` (`experience_level`).

---

### 3.3 `client_profiles`
Extension table (1:1) for users with `role = 'client'`.

| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `profile_id` | `uuid` | `PK, FK -> profiles.id ON DELETE CASCADE` | Shared PK enforces 1:1 |
| `company_name` | `text` | `NULL` | Optional organization name |
| `description` | `text` | `NOT NULL` | Client / organization overview |
| `website_url` | `text` | `NULL` | Optional validated URL |
| `total_projects_count` | `integer` | `NOT NULL, DEFAULT 0` | Denormalized count |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

---

### 3.4 `categories` & `skills` (Reference Taxonomy)

**`categories`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `slug` | `text` | `UNIQUE, NOT NULL` |
| `name` | `text` | `UNIQUE, NOT NULL` |
| `description` | `text` | `NULL` |
| `sort_order` | `integer` | `NOT NULL, DEFAULT 0` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

**`skills`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `slug` | `text` | `UNIQUE, NOT NULL` |
| `name` | `text` | `UNIQUE, NOT NULL` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

**`freelancer_skills`**
| Column | Type | Constraints / Default |
|---|---|---|
| `freelancer_id` | `uuid` | `FK -> freelancer_profiles.profile_id ON DELETE CASCADE` |
| `skill_id` | `uuid` | `FK -> skills.id ON DELETE CASCADE` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

- **Primary Key:** `(freelancer_id, skill_id)`. **Index:** `idx_freelancer_skills_skill` (`skill_id`).

---

### 3.5 `projects`, `project_skills`, `project_attachments`

**`projects`**
| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `client_id` | `uuid` | `NOT NULL, FK -> client_profiles.profile_id ON DELETE RESTRICT` | Project owner |
| `category_id` | `uuid` | `NOT NULL, FK -> categories.id ON DELETE RESTRICT` | |
| `title` | `text` | `NOT NULL` | |
| `description` | `text` | `NOT NULL` | Detailed scope & requirements |
| `budget_type` | `budget_type` | `NOT NULL` | `'fixed'` or `'hourly'` |
| `budget_min_cents` | `integer` | `NOT NULL, CHECK (budget_min_cents > 0)` | Stored in integer cents |
| `budget_max_cents` | `integer` | `NOT NULL, CHECK (budget_max_cents >= budget_min_cents)` | Stored in integer cents |
| `deadline` | `timestamptz` | `NOT NULL` | Target completion date |
| `expected_duration_days` | `integer` | `NOT NULL, CHECK (expected_duration_days > 0)` | |
| `status` | `project_status` | `NOT NULL, DEFAULT 'open'` | `draft`, `open`, `in_progress`, `completed`, `closed` |
| `assigned_freelancer_id` | `uuid` | `NULL, FK -> freelancer_profiles.profile_id ON DELETE SET NULL` | Set atomically on proposal acceptance |
| `accepted_proposal_id` | `uuid` | `NULL` (FK -> `proposals.id`, `DEFERRABLE` / Drizzle `AnyPgColumn`) | Set atomically on proposal acceptance |
| `published_at` | `timestamptz` | `NULL` | Set when transitioning to `open` |
| `completed_at` | `timestamptz` | `NULL` | Set when all milestones approved |
| `closed_at` | `timestamptz` | `NULL` | Set if closed before completion |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Indexes:** `idx_projects_client_id`, `idx_projects_assigned_freelancer_id`, `idx_projects_status_published` (`status`, `published_at DESC`), `idx_projects_category_status` (`category_id`, `status`), `idx_projects_budget` (`budget_min_cents`, `budget_max_cents`).

**`project_skills`**
| Column | Type | Constraints / Default |
|---|---|---|
| `project_id` | `uuid` | `FK -> projects.id ON DELETE CASCADE` |
| `skill_id` | `uuid` | `FK -> skills.id ON DELETE CASCADE` |

- **Primary Key:** `(project_id, skill_id)`. **Index:** `idx_project_skills_skill` (`skill_id`).

**`project_attachments`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE CASCADE` |
| `uploaded_by_profile_id` | `uuid` | `NOT NULL, FK -> profiles.id` |
| `file_name` | `text` | `NOT NULL` |
| `storage_path` | `text` | `NOT NULL, UNIQUE` |
| `mime_type` | `text` | `NOT NULL` |
| `file_size_bytes` | `integer` | `NOT NULL, CHECK (file_size_bytes > 0)` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

---

### 3.6 `proposals` & `proposal_milestones`

**`proposals`**
| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE CASCADE` | |
| `freelancer_id` | `uuid` | `NOT NULL, FK -> freelancer_profiles.profile_id ON DELETE RESTRICT` | |
| `cover_letter` | `text` | `NOT NULL` | |
| `proposed_price_cents` | `integer` | `NOT NULL, CHECK (proposed_price_cents > 0)` | |
| `estimated_duration_days` | `integer` | `NOT NULL, CHECK (estimated_duration_days > 0)` | |
| `status` | `proposal_status` | `NOT NULL, DEFAULT 'pending'` | |
| `submitted_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |
| `responded_at` | `timestamptz` | `NULL` | Acceptance or rejection time |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Unique Indexes (Critical Business Invariants):**
  - `uq_proposals_active_freelancer_project`: `UNIQUE (project_id, freelancer_id) WHERE status IN ('pending', 'accepted')` — prevents duplicate active proposals while allowing a freelancer to resubmit only if explicitly withdrawn/archived if ever permitted, or cleanly blocking active duplicates.
  - `uq_proposals_single_accepted_per_project`: `UNIQUE (project_id) WHERE status = 'accepted'` — guarantees at database level that at most one proposal can ever be accepted per project.
- **Indexes:** `idx_proposals_project_status` (`project_id`, `status`), `idx_proposals_freelancer_status` (`freelancer_id`, `status`).

**`proposal_milestones`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `proposal_id` | `uuid` | `NOT NULL, FK -> proposals.id ON DELETE CASCADE` |
| `sequence_number` | `integer` | `NOT NULL, CHECK (sequence_number > 0)` |
| `title` | `text` | `NOT NULL` |
| `description` | `text` | `NOT NULL` |
| `amount_cents` | `integer` | `NOT NULL, CHECK (amount_cents > 0)` |
| `due_days_offset` | `integer` | `NULL, CHECK (due_days_offset > 0)` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

- **Unique Constraint:** `UNIQUE (proposal_id, sequence_number)`.

---

### 3.7 `milestones`

| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE CASCADE` | |
| `title` | `text` | `NOT NULL` | |
| `description` | `text` | `NOT NULL` | |
| `agreed_amount_cents` | `integer` | `NOT NULL, CHECK (agreed_amount_cents > 0)` | |
| `deadline` | `timestamptz` | `NOT NULL` | |
| `sequence_number` | `integer` | `NOT NULL, CHECK (sequence_number > 0)` | Order within project |
| `depends_on_milestone_id` | `uuid` | `NULL, FK -> milestones.id ON DELETE SET NULL` | Must belong to same `project_id` with lower `sequence_number` |
| `status` | `milestone_status` | `NOT NULL, DEFAULT 'pending'` | `pending`, `submitted`, `approved`, `rejected` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Constraints:** `UNIQUE (project_id, sequence_number)`, `CHECK (depends_on_milestone_id IS DISTINCT FROM id)`.
- **Indexes:** `idx_milestones_project_seq` (`project_id`, `sequence_number`), `idx_milestones_status` (`project_id`, `status`).

---

### 3.8 `deliverables`, `deliverable_attachments`, `deliverable_reviews`

**`deliverables`** (Immutable per-submission revision record)
| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `milestone_id` | `uuid` | `NOT NULL, FK -> milestones.id ON DELETE CASCADE` | |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE CASCADE` | Denormalized for fast participant queries |
| `submitted_by_freelancer_id` | `uuid` | `NOT NULL, FK -> freelancer_profiles.profile_id` | |
| `version_number` | `integer` | `NOT NULL, CHECK (version_number > 0)` | Auto-incremented per milestone (v1, v2...) |
| `description` | `text` | `NOT NULL` | Summary of delivered work |
| `submission_notes` | `text` | `NULL` | Revision notes / instructions |
| `external_links` | `jsonb` | `NOT NULL, DEFAULT '[]'::jsonb` | Array of `{ label: string, url: string }` |
| `status` | `deliverable_status` | `NOT NULL, DEFAULT 'pending_review'` | `pending_review`, `approved`, `rejected` |
| `submitted_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Unique Constraint:** `UNIQUE (milestone_id, version_number)`.
- **Partial Unique Index:** `uq_deliverables_one_pending_per_milestone`: `UNIQUE (milestone_id) WHERE status = 'pending_review'` — prevents concurrent double-submissions while a review is pending.
- **Indexes:** `idx_deliverables_milestone_version` (`milestone_id`, `version_number DESC`).

**`deliverable_attachments`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `deliverable_id` | `uuid` | `NOT NULL, FK -> deliverables.id ON DELETE CASCADE` |
| `file_name` | `text` | `NOT NULL` |
| `storage_path` | `text` | `NOT NULL, UNIQUE` |
| `mime_type` | `text` | `NOT NULL` |
| `file_size_bytes` | `integer` | `NOT NULL, CHECK (file_size_bytes > 0)` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

**`deliverable_reviews`**
| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `deliverable_id` | `uuid` | `NOT NULL, UNIQUE, FK -> deliverables.id ON DELETE CASCADE` | One immutable decision per version |
| `milestone_id` | `uuid` | `NOT NULL, FK -> milestones.id ON DELETE CASCADE` | |
| `reviewer_client_id` | `uuid` | `NOT NULL, FK -> client_profiles.profile_id` | Must match `project.client_id` |
| `decision` | `review_decision` | `NOT NULL` | `'approved'` or `'rejected'` |
| `feedback` | `text` | `NOT NULL` | Required for rejections, optional/encouraged for approvals |
| `reviewed_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |

- **Indexes:** `idx_deliverable_reviews_milestone` (`milestone_id`, `reviewed_at DESC`).

---

### 3.9 `simulated_payments`

| Column | Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` | |
| `reference_code` | `text` | `UNIQUE, NOT NULL` | e.g., `SIM-2026-XXXXXX` |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE RESTRICT` | |
| `milestone_id` | `uuid` | `NOT NULL, UNIQUE, FK -> milestones.id ON DELETE RESTRICT` | At most 1 simulated payout per milestone |
| `client_id` | `uuid` | `NOT NULL, FK -> client_profiles.profile_id` | |
| `freelancer_id` | `uuid` | `NOT NULL, FK -> freelancer_profiles.profile_id` | |
| `amount_cents` | `integer` | `NOT NULL, CHECK (amount_cents > 0)` | Mirrors `milestone.agreed_amount_cents` |
| `currency` | `varchar(3)` | `NOT NULL, DEFAULT 'USD'` | Display currency |
| `status` | `simulated_payment_status` | `NOT NULL, DEFAULT 'released_simulated'` | `pending`, `released_simulated`, `cancelled` |
| `is_simulated` | `boolean` | `NOT NULL, DEFAULT true, CHECK (is_simulated = true)` | Explicit schema-level guard |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | |
| `completed_at` | `timestamptz` | `NULL` | Populated when `released_simulated` |

- **Indexes:** `idx_sim_payments_client` (`client_id`, `created_at DESC`), `idx_sim_payments_freelancer` (`freelancer_id`, `created_at DESC`), `idx_sim_payments_project` (`project_id`).

---

### 3.10 `reviews`, `notifications`, `bookmarks`, `project_activity_logs`

**`reviews`** (Post-completion client rating of assigned freelancer)
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `project_id` | `uuid` | `NOT NULL, UNIQUE, FK -> projects.id ON DELETE CASCADE` |
| `client_id` | `uuid` | `NOT NULL, FK -> client_profiles.profile_id` |
| `freelancer_id` | `uuid` | `NOT NULL, FK -> freelancer_profiles.profile_id` |
| `rating` | `smallint` | `NOT NULL, CHECK (rating BETWEEN 1 AND 5)` |
| `comment` | `text` | `NOT NULL` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

**`notifications`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `recipient_profile_id` | `uuid` | `NOT NULL, FK -> profiles.id ON DELETE CASCADE` |
| `type` | `notification_type` | `NOT NULL` |
| `title` | `text` | `NOT NULL` |
| `body` | `text` | `NOT NULL` |
| `action_url` | `text` | `NOT NULL` |
| `is_read` | `boolean` | `NOT NULL, DEFAULT false` |
| `read_at` | `timestamptz` | `NULL` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

- **Indexes:** `idx_notifications_recipient_unread` (`recipient_profile_id`, `is_read`, `created_at DESC`).

**`bookmarks`**
| Column | Type | Constraints / Default |
|---|---|---|
| `freelancer_id` | `uuid` | `FK -> freelancer_profiles.profile_id ON DELETE CASCADE` |
| `project_id` | `uuid` | `FK -> projects.id ON DELETE CASCADE` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

- **Primary Key:** `(freelancer_id, project_id)`.

**`project_activity_logs`**
| Column | Type | Constraints / Default |
|---|---|---|
| `id` | `uuid` | `PK, DEFAULT gen_random_uuid()` |
| `project_id` | `uuid` | `NOT NULL, FK -> projects.id ON DELETE CASCADE` |
| `actor_profile_id` | `uuid` | `NOT NULL, FK -> profiles.id` |
| `event_type` | `text` | `NOT NULL` |
| `entity_type` | `text` | `NOT NULL` |
| `entity_id` | `uuid` | `NULL` |
| `summary` | `text` | `NOT NULL` |
| `metadata` | `jsonb` | `NOT NULL, DEFAULT '{}'::jsonb` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` |

- **Indexes:** `idx_activity_logs_project_created` (`project_id`, `created_at DESC`).

---

## 4. Key Database Design Decisions

1. **Integer Cents for All Monetary Values:** Budgets, proposed prices, milestone amounts, and simulated payouts use `integer` cents (`_cents`) instead of floating-point numbers to eliminate precision drift when summing milestones against proposal totals.
2. **Separated `profiles` + Role Extension Tables:** `profiles` acts as the single 1:1 anchor to `supabase_user_id`, while `freelancer_profiles` and `client_profiles` isolate role-specific columns cleanly without sparse nulls.
3. **Partial Unique Indexes for Concurrency Safety:** `uq_proposals_active_freelancer_project` and `uq_proposals_single_accepted_per_project` enforce uniqueness inside PostgreSQL even under simultaneous requests.
4. **Resolving the `projects` <-> `proposals` Circular Reference:** `projects.accepted_proposal_id` references `proposals.id` while `proposals.project_id` references `projects.id`. In Drizzle, `accepted_proposal_id` is typed using `AnyPgColumn` and remains `NULL` until proposal acceptance updates `projects` inside the acceptance transaction.
5. **Single-Predecessor `depends_on_milestone_id` vs. M:N Dependency Graph:** Each milestone optionally references one predecessor (`depends_on_milestone_id`) within the same project whose `sequence_number` is strictly lower, preventing dependency cycles by construction while keeping queries fast and UI timelines unambiguous.
6. **Immutable Deliverable Versions & Review Records:** Rejecting a deliverable never overwrites v1; instead, `deliverables` holds `v1` (`rejected`) alongside its `deliverable_reviews` record, and resubmission inserts `v2` (`pending_review`).

---

## 5. Operations Requiring ACID Transactions (`db.transaction`)

1. **Onboarding Completion:** Insert `profiles` + `client_profiles` or `freelancer_profiles` (+ initial `freelancer_skills`) atomically.
2. **Project Creation / Skill Sync:** Insert `projects` + `project_skills` + optional `project_attachments` + `client_profiles.total_projects_count` increment + `project_activity_logs`.
3. **Proposal Submission:** Insert `proposals` + `proposal_milestones` + `notifications` (to client) + `project_activity_logs`.
4. **Proposal Acceptance (Highest Concurrency Risk):** Lock `projects` (`FOR UPDATE`) and `proposals` (`FOR UPDATE`) -> verify `open` & `pending` -> accept target proposal -> reject all other pending proposals -> update project (`in_progress`, `assigned_freelancer_id`, `accepted_proposal_id`) -> copy `proposal_milestones` into `milestones` -> notify accepted & rejected freelancers -> log activity.
5. **Deliverable Submission:** Lock `milestones` (`FOR UPDATE`) -> verify assigned freelancer, milestone status in `('pending', 'rejected')`, and predecessor dependency `approved` -> compute next `version_number` -> insert `deliverables` + `deliverable_attachments` -> update `milestone.status = 'submitted'` -> notify client -> log activity.
6. **Deliverable Approval & Simulated Payment:** Lock `deliverables` and `milestones` (`FOR UPDATE`) -> verify owner & `pending_review` -> insert `deliverable_reviews` (`approved`) -> update `deliverable.status = 'approved'` -> update `milestone.status = 'approved'` -> insert `simulated_payments` (`released_simulated`) -> check if all project milestones are `approved`; if so, mark `projects.status = 'completed'`, set `completed_at`, increment `freelancer_profiles.completed_projects_count` -> emit notifications & activity logs.
7. **Deliverable Rejection:** Lock `deliverables` and `milestones` (`FOR UPDATE`) -> insert `deliverable_reviews` (`rejected` + feedback) -> update `deliverable.status = 'rejected'` -> update `milestone.status = 'rejected'` -> notify freelancer -> log activity.
8. **Post-Completion Review:** Verify `project.status === 'completed'` and `client_id` ownership -> insert `reviews` -> recalculate `freelancer_profiles.rating_avg` and `reviews_count` -> notify freelancer -> log activity.
