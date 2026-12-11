import "server-only";

import { eq, sql } from "drizzle-orm";
import type { SubmitProjectReviewInput } from "@/lib/validations/review";
import { getDb } from "@/server/db";
import {
  freelancerProfiles,
  notifications,
  projectActivityLogs,
  projects,
  reviews,
} from "@/server/db/schema";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
  NotFoundError,
} from "@/server/errors";

export async function submitProjectReview(
  clientProfileId: string,
  clientName: string,
  input: SubmitProjectReviewInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [project] = await tx
      .select({
        id: projects.id,
        title: projects.title,
        clientId: projects.clientId,
        assignedFreelancerId: projects.assignedFreelancerId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, input.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }

    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can submit a freelancer review."
      );
    }

    if (project.status !== "completed") {
      throw new InvalidStateTransitionError(
        "A freelancer review can only be submitted after all milestones are approved and the project is completed."
      );
    }

    if (!project.assignedFreelancerId) {
      throw new InvalidStateTransitionError(
        "Cannot review a project with no assigned freelancer."
      );
    }

    const [existingReview] = await tx
      .select({ id: reviews.id })
      .from(reviews)
      .where(eq(reviews.projectId, project.id))
      .limit(1);

    if (existingReview) {
      throw new ConflictError("You have already reviewed this project.");
    }

    const [created] = await tx
      .insert(reviews)
      .values({
        projectId: project.id,
        clientId: clientProfileId,
        freelancerId: project.assignedFreelancerId,
        rating: input.rating,
        comment: input.comment,
      })
      .returning({ id: reviews.id });

    const [agg] = await tx
      .select({
        count: sql<number>`COUNT(*)::int`,
        avg: sql<string>`COALESCE(ROUND(AVG(${reviews.rating})::numeric, 2), 0.00)::text`,
      })
      .from(reviews)
      .where(eq(reviews.freelancerId, project.assignedFreelancerId));

    await tx
      .update(freelancerProfiles)
      .set({
        reviewsCount: agg?.count ?? 1,
        ratingAvg: agg?.avg ?? `${input.rating}.00`,
        updatedAt: new Date(),
      })
      .where(eq(freelancerProfiles.profileId, project.assignedFreelancerId));

    await tx.insert(notifications).values({
      recipientProfileId: project.assignedFreelancerId,
      type: "review_received",
      title: `New ${input.rating}-star review received`,
      body: `${clientName} left a ${input.rating}/5 review on "${project.title}".`,
      actionUrl: `/freelancers/${project.assignedFreelancerId}`,
    });

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType: "review.submitted",
      entityType: "review",
      entityId: created.id,
      summary: `Submitted a ${input.rating}/5 star review for the assigned freelancer`,
      metadata: { rating: input.rating },
    });

    return {
      reviewId: created.id,
      projectId: project.id,
      freelancerId: project.assignedFreelancerId,
      rating: input.rating,
    };
  });
}
