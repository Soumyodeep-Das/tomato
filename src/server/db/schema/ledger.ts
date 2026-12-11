import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { notificationTypeEnum, simulatedPaymentStatusEnum } from "./enums";
import { milestones } from "./execution";
import { clientProfiles, freelancerProfiles, profiles } from "./profiles";
import { projects } from "./projects";

export const simulatedPayments = pgTable(
  "simulated_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "restrict" }),
    milestoneId: uuid("milestone_id")
      .notNull()
      .unique()
      .references(() => milestones.id, { onDelete: "restrict" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientProfiles.profileId, { onDelete: "restrict" }),
    freelancerId: uuid("freelancer_id")
      .notNull()
      .references(() => freelancerProfiles.profileId, { onDelete: "restrict" }),
    amountCents: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    status: simulatedPaymentStatusEnum("status")
      .notNull()
      .default("released_simulated"),
    isSimulated: boolean("is_simulated").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("idx_sim_payments_client").on(t.clientId, t.createdAt),
    index("idx_sim_payments_freelancer").on(t.freelancerId, t.createdAt),
    index("idx_sim_payments_project").on(t.projectId),
    check("chk_sim_payments_amount_pos", sql`${t.amountCents} > 0`),
    check("chk_sim_payments_is_simulated", sql`${t.isSimulated} = true`),
  ]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .unique()
      .references(() => projects.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clientProfiles.profileId, { onDelete: "restrict" }),
    freelancerId: uuid("freelancer_id")
      .notNull()
      .references(() => freelancerProfiles.profileId, { onDelete: "restrict" }),
    rating: smallint("rating").notNull(),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_reviews_freelancer").on(t.freelancerId, t.createdAt),
    check("chk_reviews_rating_range", sql`${t.rating} BETWEEN 1 AND 5`),
  ]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientProfileId: uuid("recipient_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    actionUrl: text("action_url").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_notifications_recipient_unread").on(
      t.recipientProfileId,
      t.isRead,
      t.createdAt
    ),
  ]
);

export const projectActivityLogs = pgTable(
  "project_activity_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    eventType: text("event_type").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    summary: text("summary").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_activity_logs_project_created").on(t.projectId, t.createdAt),
  ]
);
