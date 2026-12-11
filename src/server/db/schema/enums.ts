import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["client", "freelancer"]);

export const experienceLevelEnum = pgEnum("experience_level", [
  "entry",
  "intermediate",
  "expert",
]);

export const availabilityStatusEnum = pgEnum("availability_status", [
  "available",
  "busy",
  "unavailable",
]);

export const budgetTypeEnum = pgEnum("budget_type", ["fixed", "hourly"]);

export const projectStatusEnum = pgEnum("project_status", [
  "draft",
  "open",
  "in_progress",
  "completed",
  "closed",
]);

export const proposalStatusEnum = pgEnum("proposal_status", [
  "pending",
  "accepted",
  "rejected",
  "withdrawn",
]);

export const milestoneStatusEnum = pgEnum("milestone_status", [
  "pending",
  "submitted",
  "approved",
  "rejected",
]);

export const deliverableStatusEnum = pgEnum("deliverable_status", [
  "pending_review",
  "approved",
  "rejected",
]);

export const reviewDecisionEnum = pgEnum("review_decision", [
  "approved",
  "rejected",
]);

export const simulatedPaymentStatusEnum = pgEnum("simulated_payment_status", [
  "pending",
  "released_simulated",
  "cancelled",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "proposal_received",
  "proposal_accepted",
  "proposal_rejected",
  "deliverable_submitted",
  "deliverable_approved",
  "deliverable_rejected",
  "simulated_payment_released",
  "project_completed",
  "review_received",
]);
