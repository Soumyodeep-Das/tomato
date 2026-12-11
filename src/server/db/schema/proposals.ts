import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { proposalStatusEnum } from "./enums";
import { freelancerProfiles } from "./profiles";
import { projects } from "./projects";

export const proposals = pgTable(
  "proposals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references((): AnyPgColumn => projects.id, { onDelete: "cascade" }),
    freelancerId: uuid("freelancer_id")
      .notNull()
      .references(() => freelancerProfiles.profileId, { onDelete: "restrict" }),
    coverLetter: text("cover_letter").notNull(),
    proposedPriceCents: integer("proposed_price_cents").notNull(),
    estimatedDurationDays: integer("estimated_duration_days").notNull(),
    status: proposalStatusEnum("status").notNull().default("pending"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_proposals_project_status").on(t.projectId, t.status),
    index("idx_proposals_freelancer_status").on(t.freelancerId, t.status),
    uniqueIndex("uq_proposals_active_freelancer_project")
      .on(t.projectId, t.freelancerId)
      .where(sql`${t.status} IN ('pending', 'accepted')`),
    uniqueIndex("uq_proposals_single_accepted_per_project")
      .on(t.projectId)
      .where(sql`${t.status} = 'accepted'`),
    check("chk_proposals_price_pos", sql`${t.proposedPriceCents} > 0`),
    check("chk_proposals_duration_pos", sql`${t.estimatedDurationDays} > 0`),
  ]
);

export const proposalMilestones = pgTable(
  "proposal_milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => proposals.id, { onDelete: "cascade" }),
    sequenceNumber: integer("sequence_number").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    amountCents: integer("amount_cents").notNull(),
    dueDaysOffset: integer("due_days_offset"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("uq_proposal_milestones_seq").on(t.proposalId, t.sequenceNumber),
    check("chk_proposal_milestones_seq_pos", sql`${t.sequenceNumber} > 0`),
    check("chk_proposal_milestones_amt_pos", sql`${t.amountCents} > 0`),
    check(
      "chk_proposal_milestones_due_pos",
      sql`${t.dueDaysOffset} IS NULL OR ${t.dueDaysOffset} > 0`
    ),
  ]
);
