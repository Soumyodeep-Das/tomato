import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  availabilityStatusEnum,
  experienceLevelEnum,
  userRoleEnum,
} from "./enums";

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    supabaseUserId: uuid("supabase_user_id").notNull().unique(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    role: userRoleEnum("role").notNull(),
    avatarPath: text("avatar_path"),
    onboardingCompleted: boolean("onboarding_completed")
      .notNull()
      .default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("idx_profiles_role").on(t.role)]
);

export const freelancerProfiles = pgTable(
  "freelancer_profiles",
  {
    profileId: uuid("profile_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    headline: text("headline").notNull(),
    bio: text("bio").notNull(),
    experienceLevel: experienceLevelEnum("experience_level")
      .notNull()
      .default("intermediate"),
    hourlyRateCents: integer("hourly_rate_cents"),
    projectRateCents: integer("project_rate_cents"),
    portfolioUrl: text("portfolio_url"),
    availabilityStatus: availabilityStatusEnum("availability_status")
      .notNull()
      .default("available"),
    ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 })
      .notNull()
      .default("0.00"),
    reviewsCount: integer("reviews_count").notNull().default(0),
    completedProjectsCount: integer("completed_projects_count")
      .notNull()
      .default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("idx_freelancer_availability").on(t.availabilityStatus),
    index("idx_freelancer_experience").on(t.experienceLevel),
    check(
      "chk_freelancer_hourly_rate_pos",
      sql`${t.hourlyRateCents} IS NULL OR ${t.hourlyRateCents} > 0`
    ),
    check(
      "chk_freelancer_project_rate_pos",
      sql`${t.projectRateCents} IS NULL OR ${t.projectRateCents} > 0`
    ),
  ]
);

export const clientProfiles = pgTable("client_profiles", {
  profileId: uuid("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  companyName: text("company_name"),
  description: text("description").notNull(),
  websiteUrl: text("website_url"),
  totalProjectsCount: integer("total_projects_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
