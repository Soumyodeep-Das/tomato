CREATE TYPE "public"."availability_status" AS ENUM('available', 'busy', 'unavailable');--> statement-breakpoint
CREATE TYPE "public"."budget_type" AS ENUM('fixed', 'hourly');--> statement-breakpoint
CREATE TYPE "public"."deliverable_status" AS ENUM('pending_review', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."experience_level" AS ENUM('entry', 'intermediate', 'expert');--> statement-breakpoint
CREATE TYPE "public"."milestone_status" AS ENUM('pending', 'submitted', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('proposal_received', 'proposal_accepted', 'proposal_rejected', 'deliverable_submitted', 'deliverable_approved', 'deliverable_rejected', 'simulated_payment_released', 'project_completed', 'review_received');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('draft', 'open', 'in_progress', 'completed', 'closed');--> statement-breakpoint
CREATE TYPE "public"."proposal_status" AS ENUM('pending', 'accepted', 'rejected', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."review_decision" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."simulated_payment_status" AS ENUM('pending', 'released_simulated', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('client', 'freelancer');--> statement-breakpoint
CREATE TABLE "deliverable_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"deliverable_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliverable_attachments_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "chk_deliverable_attachment_size_pos" CHECK ("deliverable_attachments"."file_size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "deliverable_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"deliverable_id" uuid NOT NULL,
	"milestone_id" uuid NOT NULL,
	"reviewer_client_id" uuid NOT NULL,
	"decision" "review_decision" NOT NULL,
	"feedback" text NOT NULL,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliverable_reviews_deliverable_id_unique" UNIQUE("deliverable_id")
);
--> statement-breakpoint
CREATE TABLE "deliverables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"milestone_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"submitted_by_freelancer_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"description" text NOT NULL,
	"submission_notes" text,
	"external_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "deliverable_status" DEFAULT 'pending_review' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_deliverables_milestone_version" UNIQUE("milestone_id","version_number"),
	CONSTRAINT "chk_deliverables_version_pos" CHECK ("deliverables"."version_number" > 0)
);
--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"agreed_amount_cents" integer NOT NULL,
	"deadline" timestamp with time zone NOT NULL,
	"sequence_number" integer NOT NULL,
	"depends_on_milestone_id" uuid,
	"status" "milestone_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_milestones_project_seq" UNIQUE("project_id","sequence_number"),
	CONSTRAINT "chk_milestones_amount_pos" CHECK ("milestones"."agreed_amount_cents" > 0),
	CONSTRAINT "chk_milestones_seq_pos" CHECK ("milestones"."sequence_number" > 0),
	CONSTRAINT "chk_milestones_no_self_dep" CHECK ("milestones"."depends_on_milestone_id" IS DISTINCT FROM "milestones"."id")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_profile_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"action_url" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"actor_profile_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid,
	"summary" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"freelancer_id" uuid NOT NULL,
	"rating" smallint NOT NULL,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_project_id_unique" UNIQUE("project_id"),
	CONSTRAINT "chk_reviews_rating_range" CHECK ("reviews"."rating" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "simulated_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"project_id" uuid NOT NULL,
	"milestone_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"freelancer_id" uuid NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'USD' NOT NULL,
	"status" "simulated_payment_status" DEFAULT 'released_simulated' NOT NULL,
	"is_simulated" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "simulated_payments_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "simulated_payments_milestone_id_unique" UNIQUE("milestone_id"),
	CONSTRAINT "chk_sim_payments_amount_pos" CHECK ("simulated_payments"."amount_cents" > 0),
	CONSTRAINT "chk_sim_payments_is_simulated" CHECK ("simulated_payments"."is_simulated" = true)
);
--> statement-breakpoint
CREATE TABLE "client_profiles" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"company_name" text,
	"description" text NOT NULL,
	"website_url" text,
	"total_projects_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freelancer_profiles" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"headline" text NOT NULL,
	"bio" text NOT NULL,
	"experience_level" "experience_level" DEFAULT 'intermediate' NOT NULL,
	"hourly_rate_cents" integer,
	"project_rate_cents" integer,
	"portfolio_url" text,
	"availability_status" "availability_status" DEFAULT 'available' NOT NULL,
	"rating_avg" numeric(3, 2) DEFAULT '0.00' NOT NULL,
	"reviews_count" integer DEFAULT 0 NOT NULL,
	"completed_projects_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_freelancer_hourly_rate_pos" CHECK ("freelancer_profiles"."hourly_rate_cents" IS NULL OR "freelancer_profiles"."hourly_rate_cents" > 0),
	CONSTRAINT "chk_freelancer_project_rate_pos" CHECK ("freelancer_profiles"."project_rate_cents" IS NULL OR "freelancer_profiles"."project_rate_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supabase_user_id" uuid NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"role" "user_role" NOT NULL,
	"avatar_path" text,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_supabase_user_id_unique" UNIQUE("supabase_user_id")
);
--> statement-breakpoint
CREATE TABLE "bookmarks" (
	"freelancer_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmarks_freelancer_id_project_id_pk" PRIMARY KEY("freelancer_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "project_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"uploaded_by_profile_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_attachments_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "chk_project_attachment_size_pos" CHECK ("project_attachments"."file_size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "project_skills" (
	"project_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "project_skills_project_id_skill_id_pk" PRIMARY KEY("project_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"budget_type" "budget_type" NOT NULL,
	"budget_min_cents" integer NOT NULL,
	"budget_max_cents" integer NOT NULL,
	"deadline" timestamp with time zone NOT NULL,
	"expected_duration_days" integer NOT NULL,
	"status" "project_status" DEFAULT 'open' NOT NULL,
	"assigned_freelancer_id" uuid,
	"accepted_proposal_id" uuid,
	"published_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_projects_budget_min_pos" CHECK ("projects"."budget_min_cents" > 0),
	CONSTRAINT "chk_projects_budget_range" CHECK ("projects"."budget_max_cents" >= "projects"."budget_min_cents"),
	CONSTRAINT "chk_projects_duration_pos" CHECK ("projects"."expected_duration_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "proposal_milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proposal_id" uuid NOT NULL,
	"sequence_number" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"due_days_offset" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_proposal_milestones_seq" UNIQUE("proposal_id","sequence_number"),
	CONSTRAINT "chk_proposal_milestones_seq_pos" CHECK ("proposal_milestones"."sequence_number" > 0),
	CONSTRAINT "chk_proposal_milestones_amt_pos" CHECK ("proposal_milestones"."amount_cents" > 0),
	CONSTRAINT "chk_proposal_milestones_due_pos" CHECK ("proposal_milestones"."due_days_offset" IS NULL OR "proposal_milestones"."due_days_offset" > 0)
);
--> statement-breakpoint
CREATE TABLE "proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"freelancer_id" uuid NOT NULL,
	"cover_letter" text NOT NULL,
	"proposed_price_cents" integer NOT NULL,
	"estimated_duration_days" integer NOT NULL,
	"status" "proposal_status" DEFAULT 'pending' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_proposals_price_pos" CHECK ("proposals"."proposed_price_cents" > 0),
	CONSTRAINT "chk_proposals_duration_pos" CHECK ("proposals"."estimated_duration_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "freelancer_skills" (
	"freelancer_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "freelancer_skills_freelancer_id_skill_id_pk" PRIMARY KEY("freelancer_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_slug_unique" UNIQUE("slug"),
	CONSTRAINT "skills_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "deliverable_attachments" ADD CONSTRAINT "deliverable_attachments_deliverable_id_deliverables_id_fk" FOREIGN KEY ("deliverable_id") REFERENCES "public"."deliverables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverable_reviews" ADD CONSTRAINT "deliverable_reviews_deliverable_id_deliverables_id_fk" FOREIGN KEY ("deliverable_id") REFERENCES "public"."deliverables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverable_reviews" ADD CONSTRAINT "deliverable_reviews_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverable_reviews" ADD CONSTRAINT "deliverable_reviews_reviewer_client_id_client_profiles_profile_id_fk" FOREIGN KEY ("reviewer_client_id") REFERENCES "public"."client_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_submitted_by_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("submitted_by_freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_depends_on_milestone_id_milestones_id_fk" FOREIGN KEY ("depends_on_milestone_id") REFERENCES "public"."milestones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_profile_id_profiles_id_fk" FOREIGN KEY ("recipient_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_activity_logs" ADD CONSTRAINT "project_activity_logs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_activity_logs" ADD CONSTRAINT "project_activity_logs_actor_profile_id_profiles_id_fk" FOREIGN KEY ("actor_profile_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_client_id_client_profiles_profile_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulated_payments" ADD CONSTRAINT "simulated_payments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulated_payments" ADD CONSTRAINT "simulated_payments_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulated_payments" ADD CONSTRAINT "simulated_payments_client_id_client_profiles_profile_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulated_payments" ADD CONSTRAINT "simulated_payments_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_profiles" ADD CONSTRAINT "client_profiles_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freelancer_profiles" ADD CONSTRAINT "freelancer_profiles_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_attachments" ADD CONSTRAINT "project_attachments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_attachments" ADD CONSTRAINT "project_attachments_uploaded_by_profile_id_profiles_id_fk" FOREIGN KEY ("uploaded_by_profile_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_client_id_client_profiles_profile_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_assigned_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("assigned_freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_accepted_proposal_id_proposals_id_fk" FOREIGN KEY ("accepted_proposal_id") REFERENCES "public"."proposals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposal_milestones" ADD CONSTRAINT "proposal_milestones_proposal_id_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."proposals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freelancer_skills" ADD CONSTRAINT "freelancer_skills_freelancer_id_freelancer_profiles_profile_id_fk" FOREIGN KEY ("freelancer_id") REFERENCES "public"."freelancer_profiles"("profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freelancer_skills" ADD CONSTRAINT "freelancer_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_deliverable_attachments_deliverable" ON "deliverable_attachments" USING btree ("deliverable_id");--> statement-breakpoint
CREATE INDEX "idx_deliverable_reviews_milestone" ON "deliverable_reviews" USING btree ("milestone_id","reviewed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_deliverables_one_pending_per_milestone" ON "deliverables" USING btree ("milestone_id") WHERE "deliverables"."status" = 'pending_review';--> statement-breakpoint
CREATE INDEX "idx_deliverables_milestone_version" ON "deliverables" USING btree ("milestone_id","version_number");--> statement-breakpoint
CREATE INDEX "idx_milestones_project_seq" ON "milestones" USING btree ("project_id","sequence_number");--> statement-breakpoint
CREATE INDEX "idx_milestones_status" ON "milestones" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "idx_notifications_recipient_unread" ON "notifications" USING btree ("recipient_profile_id","is_read","created_at");--> statement-breakpoint
CREATE INDEX "idx_activity_logs_project_created" ON "project_activity_logs" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_reviews_freelancer" ON "reviews" USING btree ("freelancer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sim_payments_client" ON "simulated_payments" USING btree ("client_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sim_payments_freelancer" ON "simulated_payments" USING btree ("freelancer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sim_payments_project" ON "simulated_payments" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "idx_freelancer_availability" ON "freelancer_profiles" USING btree ("availability_status");--> statement-breakpoint
CREATE INDEX "idx_freelancer_experience" ON "freelancer_profiles" USING btree ("experience_level");--> statement-breakpoint
CREATE INDEX "idx_profiles_role" ON "profiles" USING btree ("role");--> statement-breakpoint
CREATE INDEX "idx_project_attachments_project" ON "project_attachments" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "idx_project_skills_skill" ON "project_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "idx_projects_client_id" ON "projects" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "idx_projects_assigned_freelancer_id" ON "projects" USING btree ("assigned_freelancer_id");--> statement-breakpoint
CREATE INDEX "idx_projects_status_published" ON "projects" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "idx_projects_category_status" ON "projects" USING btree ("category_id","status");--> statement-breakpoint
CREATE INDEX "idx_projects_budget" ON "projects" USING btree ("budget_min_cents","budget_max_cents");--> statement-breakpoint
CREATE INDEX "idx_proposals_project_status" ON "proposals" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "idx_proposals_freelancer_status" ON "proposals" USING btree ("freelancer_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_proposals_active_freelancer_project" ON "proposals" USING btree ("project_id","freelancer_id") WHERE "proposals"."status" IN ('pending', 'accepted');--> statement-breakpoint
CREATE UNIQUE INDEX "uq_proposals_single_accepted_per_project" ON "proposals" USING btree ("project_id") WHERE "proposals"."status" = 'accepted';--> statement-breakpoint
CREATE INDEX "idx_freelancer_skills_skill" ON "freelancer_skills" USING btree ("skill_id");