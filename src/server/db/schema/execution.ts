import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  deliverableStatusEnum,
  milestoneStatusEnum,
  reviewDecisionEnum,
} from "./enums";
import { clientProfiles, freelancerProfiles } from "./profiles";
import { projects } from "./projects";

export interface DeliverableExternalLink {
  label: string;
  url: string;
}

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    agreedAmountCents: integer("agreed_amount_cents").notNull(),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    dependsOnMilestoneId: uuid("depends_on_milestone_id").references(
      (): AnyPgColumn => milestones.id,
      { onDelete: "set null" }
    ),
    status: milestoneStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("uq_milestones_project_seq").on(t.projectId, t.sequenceNumber),
    index("idx_milestones_project_seq").on(t.projectId, t.sequenceNumber),
    index("idx_milestones_status").on(t.projectId, t.status),
    check("chk_milestones_amount_pos", sql`${t.agreedAmountCents} > 0`),
    check("chk_milestones_seq_pos", sql`${t.sequenceNumber} > 0`),
    check(
      "chk_milestones_no_self_dep",
      sql`${t.dependsOnMilestoneId} IS DISTINCT FROM ${t.id}`
    ),
  ]
);

export const deliverables = pgTable(
  "deliverables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    milestoneId: uuid("milestone_id")
      .notNull()
      .references(() => milestones.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    submittedByFreelancerId: uuid("submitted_by_freelancer_id")
      .notNull()
      .references(() => freelancerProfiles.profileId, { onDelete: "restrict" }),
    versionNumber: integer("version_number").notNull(),
    description: text("description").notNull(),
    submissionNotes: text("submission_notes"),
    externalLinks: jsonb("external_links")
      .$type<DeliverableExternalLink[]>()
      .notNull()
      .default([]),
    status: deliverableStatusEnum("status").notNull().default("pending_review"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("uq_deliverables_milestone_version").on(
      t.milestoneId,
      t.versionNumber
    ),
    uniqueIndex("uq_deliverables_one_pending_per_milestone")
      .on(t.milestoneId)
      .where(sql`${t.status} = 'pending_review'`),
    index("idx_deliverables_milestone_version").on(
      t.milestoneId,
      t.versionNumber
    ),
    check("chk_deliverables_version_pos", sql`${t.versionNumber} > 0`),
  ]
);

export const deliverableAttachments = pgTable(
  "deliverable_attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deliverableId: uuid("deliverable_id")
      .notNull()
      .references(() => deliverables.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_deliverable_attachments_deliverable").on(t.deliverableId),
    check("chk_deliverable_attachment_size_pos", sql`${t.fileSizeBytes} > 0`),
  ]
);

export const deliverableReviews = pgTable(
  "deliverable_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deliverableId: uuid("deliverable_id")
      .notNull()
      .unique()
      .references(() => deliverables.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id")
      .notNull()
      .references(() => milestones.id, { onDelete: "cascade" }),
    reviewerClientId: uuid("reviewer_client_id")
      .notNull()
      .references(() => clientProfiles.profileId, { onDelete: "restrict" }),
    decision: reviewDecisionEnum("decision").notNull(),
    feedback: text("feedback").notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_deliverable_reviews_milestone").on(t.milestoneId, t.reviewedAt),
  ]
);
