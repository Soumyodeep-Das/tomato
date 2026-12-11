import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { budgetTypeEnum, projectStatusEnum } from "./enums";
import { clientProfiles, freelancerProfiles, profiles } from "./profiles";
import { proposals } from "./proposals";
import { categories, skills } from "./taxonomy";

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientProfiles.profileId, { onDelete: "restrict" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    budgetType: budgetTypeEnum("budget_type").notNull(),
    budgetMinCents: integer("budget_min_cents").notNull(),
    budgetMaxCents: integer("budget_max_cents").notNull(),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    expectedDurationDays: integer("expected_duration_days").notNull(),
    status: projectStatusEnum("status").notNull().default("open"),
    assignedFreelancerId: uuid("assigned_freelancer_id").references(
      () => freelancerProfiles.profileId,
      { onDelete: "set null" }
    ),
    acceptedProposalId: uuid("accepted_proposal_id").references(
      (): AnyPgColumn => proposals.id,
      { onDelete: "set null" }
    ),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_projects_client_id").on(t.clientId),
    index("idx_projects_assigned_freelancer_id").on(t.assignedFreelancerId),
    index("idx_projects_status_published").on(t.status, t.publishedAt),
    index("idx_projects_category_status").on(t.categoryId, t.status),
    index("idx_projects_budget").on(t.budgetMinCents, t.budgetMaxCents),
    check("chk_projects_budget_min_pos", sql`${t.budgetMinCents} > 0`),
    check(
      "chk_projects_budget_range",
      sql`${t.budgetMaxCents} >= ${t.budgetMinCents}`
    ),
    check("chk_projects_duration_pos", sql`${t.expectedDurationDays} > 0`),
  ]
);

export const projectSkills = pgTable(
  "project_skills",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.skillId] }),
    index("idx_project_skills_skill").on(t.skillId),
  ]
);

export const projectAttachments = pgTable(
  "project_attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    uploadedByProfileId: uuid("uploaded_by_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    fileName: text("file_name").notNull(),
    storagePath: text("storage_path").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_project_attachments_project").on(t.projectId),
    check("chk_project_attachment_size_pos", sql`${t.fileSizeBytes} > 0`),
  ]
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    freelancerId: uuid("freelancer_id")
      .notNull()
      .references(() => freelancerProfiles.profileId, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.freelancerId, t.projectId] })]
);
