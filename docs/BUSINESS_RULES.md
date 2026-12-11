# TOMATO — Business Rules & State Transitions

> **Status:** Domain Logic & State Machine Specification (Phase 4)  
> **Enforcement Rule:** Every state transition and authorization rule below MUST be enforced on the server inside `src/server/services/` and backed by Neon PostgreSQL constraints. UI disabling is purely advisory.

---

## 1. Role-Based Access Rules

1. **Identity & Onboarding Gate:**
   - Every authenticated route (except `/onboarding`, `/auth/callback`, `/reset-password`) requires a verified Supabase Auth user (`supabase.auth.getUser()`) **and** a Neon `profiles` row with `onboarding_completed = true`.
2. **Immutable Role Assignment:**
   - A user chooses `client` or `freelancer` once during onboarding.
   - Any attempt to modify `profiles.role` via Server Actions, form payloads, or API parameters is ignored/rejected (`ForbiddenError`).
3. **Strict Role Separation:**
   - Only `client` accounts may create, publish, edit, or close projects, accept/reject proposals, manage agreed milestones, review deliverables, or write post-completion reviews.
   - Only `freelancer` accounts may bookmark projects, submit/withdraw proposals, or submit/resubmit deliverables on assigned projects.
4. **Resource Ownership & Participation:**
   - **Project Owner (`project.client_id === caller.profileId`):** Exclusive authority over proposal evaluation, milestone plan updates (within workflow rules), and deliverable reviews for that project.
   - **Assigned Freelancer (`project.assigned_freelancer_id === caller.profileId`):** Exclusive authority to view private workspace details and submit deliverables for that project.
   - **Unassigned Users:** Cannot access `/projects/[id]/workspace`, `/projects/[id]/milestones/[milestoneId]`, `/projects/[id]/history`, private deliverables, or simulated payment records.

---

## 2. Project Lifecycle

### States
- `draft`: Created by client, visible only to owning client.
- `open`: Published to marketplace, accepting freelancer proposals.
- `in_progress`: One proposal has been accepted and a freelancer is assigned; milestones are active.
- `completed`: All agreed milestones have been approved (terminal success state).
- `closed`: Manually closed by owning client before assigning a freelancer (terminal state).

```mermaid
stateDiagram-v2
    [*] --> draft : Client saves draft
    [*] --> open : Client publishes directly
    draft --> open : Client publishes
    draft --> closed : Client discards/closes
    open --> in_progress : Client accepts 1 proposal (atomic)
    open --> closed : Client closes project (rejects pending proposals)
    in_progress --> completed : Final milestone approved (auto-transition)
    completed --> [*]
    closed --> [*]
```

### Project Rules
- Editing project scope, budget, or skills is permitted **only** when `status IN ('draft', 'open')`. Once `in_progress`, core contract scope is locked to protect the agreed proposal terms.
- Closing an `open` project atomically transitions all `pending` proposals on that project to `rejected` and notifies affected freelancers.
- A project in `in_progress` cannot be manually closed via the MVP `closeProject` action (cancellation/disputes are deferred post-MVP).

---

## 3. Proposal Lifecycle

### States
- `pending`: Submitted by freelancer on an `open` project; awaiting client decision.
- `accepted`: Winning proposal selected by project owner.
- `rejected`: Declined by client, auto-rejected when another proposal is accepted, or auto-rejected when project closes.
- `withdrawn`: Retracted by submitting freelancer before a decision is made.

```mermaid
stateDiagram-v2
    [*] --> pending : Freelancer submits proposal on open project
    pending --> accepted : Project owner accepts (atomic)
    pending --> rejected : Project owner rejects OR competing proposal accepted OR project closed
    pending --> withdrawn : Freelancer withdraws
    accepted --> [*]
    rejected --> [*]
    withdrawn --> [*]
```

### Proposal Rules
- **Project Eligibility:** Proposals can only be submitted when `project.status === 'open'`.
- **No Duplicate Active Proposals:** A freelancer cannot submit a new proposal if they already have a `pending` or `accepted` proposal on the same project (enforced in service + DB partial unique index `uq_proposals_active_freelancer_project`).
- **Single Accepted Proposal:** At most **one** proposal can be accepted per project (enforced via `FOR UPDATE` lock + DB partial unique index `uq_proposals_single_accepted_per_project`).
- **Proposed Milestone Sum Validation:** If `proposal_milestones` are provided (minimum 1 milestone required), their `amount_cents` sum MUST equal `proposal.proposed_price_cents` (`Zod` + service validation), preventing arithmetic mismatches when converting into agreed project milestones.
- **Atomic Acceptance Cascade:** Accepting proposal `P` on project `X`:
  1. Sets `P.status = 'accepted'`, `P.responded_at = now()`.
  2. Sets all other `pending` proposals on `X` to `rejected`, `responded_at = now()`.
  3. Sets `X.status = 'in_progress'`, `X.assigned_freelancer_id = P.freelancer_id`, `X.accepted_proposal_id = P.id`.
  4. Materializes `proposal_milestones` into `milestones` (sequentially ordered `1..N`, with milestone `k > 1` linked to milestone `k - 1` via `depends_on_milestone_id` by default, or independent only if explicitly configured).
  5. Creates notifications for the accepted freelancer and rejected freelancers, plus a `project_activity_logs` entry.

---

## 4. Milestone Lifecycle & Dependency Logic

### States
- `pending`: Agreed milestone not yet submitted (may be *locked* if predecessor is not yet `approved`, or *ready* if predecessor is `approved` or null).
- `submitted`: Assigned freelancer has submitted a deliverable awaiting client review.
- `approved`: Client approved the deliverable (terminal for this milestone; triggers simulated payment).
- `rejected`: Client rejected the latest deliverable; milestone returns to revision state for freelancer resubmission.

```mermaid
stateDiagram-v2
    [*] --> pending : Created on proposal acceptance or added by client
    pending --> submitted : Assigned freelancer submits v1 (requires predecessor approved)
    submitted --> approved : Project owner approves deliverable (triggers simulated payment)
    submitted --> rejected : Project owner rejects deliverable (with feedback)
    rejected --> submitted : Assigned freelancer submits revision vN+1
    approved --> [*]
```

### Milestone Dependency Rules
1. **Same-Project & Acyclic Constraint:** If `depends_on_milestone_id` is set on milestone `M`, the referenced predecessor `D` MUST belong to the exact same `project_id` and have `D.sequence_number < M.sequence_number`. This guarantees a strict DAG (acyclic by construction).
2. **Submission Gate:** A freelancer can submit (or resubmit) a deliverable for milestone `M` **if and only if**:
   - `project.status === 'in_progress'`
   - `M.status IN ('pending', 'rejected')`
   - `M.depends_on_milestone_id IS NULL` **OR** predecessor `D.status === 'approved'`
   - *(Defense in depth)* All earlier milestones marked as required prerequisites are `approved`.
3. **Client Milestone Creation / Modification Rules (`agreed workflow`):**
   - Only `project.client_id` may add or edit milestones while `project.status === 'in_progress'`.
   - **Immutability of Completed/In-Review Milestones:** A milestone with `status IN ('submitted', 'approved')` **cannot** be edited or deleted.
   - Only `pending` milestones with **zero** deliverables may be edited (title, description, deadline, agreed amount) or deleted; if `rejected`, only deadline extension is permitted so historical review context remains intact.
   - Adding a new milestone re-evaluates project completion (cannot add milestones once `project.status === 'completed'`).

---

## 5. Deliverable Lifecycle & Resubmission History

### States
- `pending_review`: Newly submitted version (`v1`, `v2`, ...) awaiting client decision.
- `approved`: Accepted by project owner (paired with `deliverable_reviews.decision = 'approved'`).
- `rejected`: Rejected by project owner (paired with `deliverable_reviews.decision = 'rejected'`).

```mermaid
stateDiagram-v2
    [*] --> pending_review : Freelancer submits deliverable v(N)
    pending_review --> approved : Client approves with review record
    pending_review --> rejected : Client rejects with required feedback
    approved --> [*]
    rejected --> [*]
```

### Rejection & Resubmission Preservation Rules
When a client **rejects** deliverable `v1`:
1. `deliverable_reviews` inserts an immutable row: `(deliverable_id = v1.id, reviewer_client_id, decision = 'rejected', feedback, reviewed_at)`.
2. `deliverables[v1].status` transitions from `pending_review` -> `rejected`. `v1` and its attachments remain permanently viewable in the milestone's history.
3. `milestones[M].status` transitions from `submitted` -> `rejected` (never marked completed!).
4. A notification (`deliverable_rejected`) is sent to the assigned freelancer, and `project_activity_logs` records the rejection.

When the freelancer **resubmits** after addressing feedback:
1. Server verifies `M.status === 'rejected'` and no `pending_review` deliverable exists (`uq_deliverables_one_pending_per_milestone`).
2. Server inserts a **new** `deliverables` row with `version_number = max(version_number) + 1` (e.g. `v2`), `status = 'pending_review'`, preserving `v1` and `v1`'s `deliverable_reviews` untouched.
3. `milestones[M].status` transitions from `rejected` -> `submitted`.
4. Client receives a `deliverable_submitted` notification referencing `v2`.

---

## 6. Simulated Payment Lifecycle

### States
- `pending`: Created if a simulated payment record is staged prior to release (reserved for future/staged flows).
- `released_simulated`: Standard status created immediately when a client approves a milestone deliverable (`completed_at = now()`, `is_simulated = true`).
- `cancelled`: Reserved for voided simulated records if a staged payment is cancelled prior to release.

```mermaid
stateDiagram-v2
    [*] --> pending : Optional staged record
    [*] --> released_simulated : Milestone approved (MVP default)
    pending --> released_simulated : Milestone approved / released
    pending --> cancelled : Milestone/project cancelled before release
    released_simulated --> [*]
    cancelled --> [*]
```

### Simulated Payment Rules
- Every simulated payment record MUST satisfy `is_simulated = true` and carry a unique `SIM-...` reference code.
- **1:1 Milestone Payout Guard:** `simulated_payments.milestone_id` is `UNIQUE`, guaranteeing an approved milestone can never generate duplicate simulated payment records.
- **Amount Integrity:** `simulated_payments.amount_cents` MUST equal `milestones.agreed_amount_cents` at approval time.
- **UI Labeling:** Every view displaying simulated payments must display a clear banner/badge stating **"Simulated Record — Academic Demo Only (No Real Money Transferred)"**.

---

## 7. Project Completion Criteria

A project transitions from `in_progress` to `completed` **automatically inside the deliverable-approval transaction** when **all** of the following hold:
1. The project has at least **1** milestone (`count(milestones) >= 1`).
2. Every milestone belonging to the project has `status = 'approved'`.

Upon meeting these criteria inside the transaction:
- `projects.status` -> `'completed'`, `projects.completed_at` -> `now()`.
- `freelancer_profiles.completed_projects_count` increments by `1`.
- Both client and freelancer receive a `project_completed` notification.
- `project_activity_logs` records `project.completed`.
- The project becomes eligible for **one** post-completion client review (`reviews` table).

---

## 8. Invalid State Transitions Matrix (Explicitly Blocked)

| Entity | Attempted Invalid Transition / Action | Server Error Returned |
|---|---|---|
| `profiles` | Changing `role` after onboarding | `403 ForbiddenError` |
| `projects` | Editing budget/scope while `in_progress` or `completed` | `422 InvalidStateTransitionError` |
| `projects` | Closing an `in_progress` or `completed` project | `422 InvalidStateTransitionError` |
| `proposals` | Submitting a proposal on `draft` / `in_progress` / `completed` / `closed` project | `422 InvalidStateTransitionError` |
| `proposals` | Submitting a second active proposal by same freelancer on same project | `409 ConflictError` |
| `proposals` | Accepting an already `rejected` or `withdrawn` proposal | `422 InvalidStateTransitionError` |
| `proposals` | Accepting a proposal when project already has an `accepted` proposal | `409 ConflictError` |
| `proposals` | Withdrawing an `accepted` or `rejected` proposal | `422 InvalidStateTransitionError` |
| `milestones` | Editing or deleting a `submitted` or `approved` milestone | `422 InvalidStateTransitionError` |
| `milestones` | Submitting deliverable when predecessor `depends_on_milestone_id` is not `approved` | `422 InvalidStateTransitionError` |
| `milestones` | Submitting deliverable for an already `approved` or `submitted` milestone | `409 ConflictError` |
| `deliverables` | Reviewing a deliverable whose `status !== 'pending_review'` | `409 ConflictError` |
| `deliverables` | Rejecting a deliverable with empty feedback | `400 ValidationError` |
| `reviews` | Submitting a client review before `project.status === 'completed'` or submitting a second review | `422` / `409` |

---

## 9. Transaction Boundaries & Audit Requirements

### Mandatory Transaction Boundaries
All multi-record state changes execute inside `db.transaction(async (tx) => { ... })` using `SELECT ... FOR UPDATE` on parent aggregate rows (`projects`, `proposals`, `milestones`, `deliverables`) in consistent lock order (`projects` -> `proposals`/`milestones` -> `deliverables`) to prevent deadlocks.

### Audit Requirements
Every state-changing domain action writes an immutable entry to `project_activity_logs` inside the same transaction:
- `project.created`, `project.published`, `project.updated`, `project.closed`
- `proposal.submitted`, `proposal.withdrawn`, `proposal.rejected`, `proposal.accepted`
- `milestone.created`, `milestone.updated`, `milestone.deleted`
- `deliverable.submitted` (includes `version_number`)
- `deliverable.approved`, `deliverable.rejected` (includes `version_number` & `decision`)
- `simulated_payment.released` (includes `reference_code` & `amount_cents`)
- `project.completed`, `review.created`
