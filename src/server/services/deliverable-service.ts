import "server-only";

import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type {
  ReviewDeliverableInput,
  SubmitDeliverableInput,
} from "@/lib/validations/deliverable";
import { getDb } from "@/server/db";
import {
  deliverableAttachments,
  deliverableReviews,
  deliverables,
  freelancerProfiles,
  milestones,
  notifications,
  projectActivityLogs,
  projects,
  simulatedPayments,
} from "@/server/db/schema";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
  NotFoundError,
} from "@/server/errors";

export async function submitDeliverable(
  freelancerProfileId: string,
  freelancerName: string,
  input: SubmitDeliverableInput
) {
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [milestone] = await tx
        .select()
        .from(milestones)
        .where(eq(milestones.id, input.milestoneId))
        .for("update")
        .limit(1);

      if (!milestone) {
        throw new NotFoundError("Milestone not found.");
      }

      const [project] = await tx
        .select({
          id: projects.id,
          title: projects.title,
          clientId: projects.clientId,
          assignedFreelancerId: projects.assignedFreelancerId,
          status: projects.status,
        })
        .from(projects)
        .where(eq(projects.id, milestone.projectId))
        .for("update")
        .limit(1);

      if (!project) {
        throw new NotFoundError("Project not found.");
      }

      if (project.assignedFreelancerId !== freelancerProfileId) {
        throw new ForbiddenError(
          "Only the freelancer assigned to this project can submit deliverables."
        );
      }

      if (project.status !== "in_progress") {
        throw new InvalidStateTransitionError(
          "Deliverables can only be submitted while the project is in progress."
        );
      }

      if (milestone.status === "submitted" || milestone.status === "approved") {
        throw new ConflictError(
          milestone.status === "submitted"
            ? "A deliverable is already awaiting client review for this milestone."
            : "This milestone has already been approved."
        );
      }

      if (milestone.dependsOnMilestoneId) {
        const [predecessor] = await tx
          .select({
            sequenceNumber: milestones.sequenceNumber,
            title: milestones.title,
            status: milestones.status,
          })
          .from(milestones)
          .where(eq(milestones.id, milestone.dependsOnMilestoneId))
          .limit(1);

        if (predecessor && predecessor.status !== "approved") {
          throw new InvalidStateTransitionError(
            `Milestone M${milestone.sequenceNumber} cannot be submitted until M${predecessor.sequenceNumber} ("${predecessor.title}") is approved.`
          );
        }
      }

      const [versionRow] = await tx
        .select({
          maxVer: sql<number>`COALESCE(MAX(${deliverables.versionNumber}), 0)::int`,
        })
        .from(deliverables)
        .where(eq(deliverables.milestoneId, milestone.id));

      const nextVersion = (versionRow?.maxVer ?? 0) + 1;

      const [created] = await tx
        .insert(deliverables)
        .values({
          milestoneId: milestone.id,
          projectId: project.id,
          submittedByFreelancerId: freelancerProfileId,
          versionNumber: nextVersion,
          description: input.description,
          submissionNotes: input.submissionNotes,
          externalLinks: input.externalLinks,
          status: "pending_review",
        })
        .returning({ id: deliverables.id });

      if (input.attachments.length > 0) {
        await tx.insert(deliverableAttachments).values(
          input.attachments.map((att) => ({
            deliverableId: created.id,
            fileName: att.fileName,
            storagePath: att.storagePath,
            mimeType: att.mimeType,
            fileSizeBytes: att.fileSizeBytes,
          }))
        );
      }

      await tx
        .update(milestones)
        .set({
          status: "submitted",
          updatedAt: new Date(),
        })
        .where(eq(milestones.id, milestone.id));

      await tx.insert(notifications).values({
        recipientProfileId: project.clientId,
        type: "deliverable_submitted",
        title: "Deliverable submitted for review",
        body: `${freelancerName} submitted v${nextVersion} for M${milestone.sequenceNumber} ("${milestone.title}") on "${project.title}".`,
        actionUrl: `/projects/${project.id}/milestones/${milestone.id}`,
      });

      await tx.insert(projectActivityLogs).values({
        projectId: project.id,
        actorProfileId: freelancerProfileId,
        eventType: "deliverable.submitted",
        entityType: "deliverable",
        entityId: created.id,
        summary: `Submitted deliverable v${nextVersion} for M${milestone.sequenceNumber}: "${milestone.title}"`,
        metadata: {
          milestoneId: milestone.id,
          versionNumber: nextVersion,
        },
      });

      return {
        deliverableId: created.id,
        projectId: project.id,
        milestoneId: milestone.id,
        versionNumber: nextVersion,
      };
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "23505"
    ) {
      throw new ConflictError(
        "A deliverable is already pending review for this milestone."
      );
    }
    throw err;
  }
}

export async function reviewDeliverable(
  clientProfileId: string,
  input: ReviewDeliverableInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [deliverable] = await tx
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, input.deliverableId))
      .for("update")
      .limit(1);

    if (!deliverable) {
      throw new NotFoundError("Deliverable not found.");
    }

    const [milestone] = await tx
      .select()
      .from(milestones)
      .where(eq(milestones.id, deliverable.milestoneId))
      .for("update")
      .limit(1);

    if (!milestone) {
      throw new NotFoundError("Milestone not found.");
    }

    const [project] = await tx
      .select({
        id: projects.id,
        title: projects.title,
        clientId: projects.clientId,
        assignedFreelancerId: projects.assignedFreelancerId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, milestone.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }

    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can review deliverables."
      );
    }

    if (deliverable.status !== "pending_review") {
      throw new ConflictError("This deliverable version has already been reviewed.");
    }

    if (milestone.status !== "submitted") {
      throw new InvalidStateTransitionError(
        "Milestone must be in submitted state to review."
      );
    }

    const now = new Date();
    const feedbackText =
      input.feedback.trim() ||
      (input.decision === "approved" ? "Approved as submitted." : "");

    await tx.insert(deliverableReviews).values({
      deliverableId: deliverable.id,
      milestoneId: milestone.id,
      reviewerClientId: clientProfileId,
      decision: input.decision,
      feedback: feedbackText,
      reviewedAt: now,
    });

    await tx
      .update(deliverables)
      .set({ status: input.decision })
      .where(eq(deliverables.id, deliverable.id));

    await tx
      .update(milestones)
      .set({ status: input.decision, updatedAt: now })
      .where(eq(milestones.id, milestone.id));

    if (project.assignedFreelancerId) {
      await tx.insert(notifications).values({
        recipientProfileId: project.assignedFreelancerId,
        type:
          input.decision === "approved"
            ? "deliverable_approved"
            : "deliverable_rejected",
        title:
          input.decision === "approved"
            ? "Milestone deliverable approved"
            : "Revision requested on deliverable",
        body:
          input.decision === "approved"
            ? `Deliverable v${deliverable.versionNumber} for M${milestone.sequenceNumber} ("${milestone.title}") was approved.`
            : `Deliverable v${deliverable.versionNumber} for M${milestone.sequenceNumber} ("${milestone.title}") requires revision.`,
        actionUrl: `/projects/${project.id}/milestones/${milestone.id}`,
      });
    }

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType:
        input.decision === "approved"
          ? "deliverable.approved"
          : "deliverable.rejected",
      entityType: "deliverable",
      entityId: deliverable.id,
      summary:
        input.decision === "approved"
          ? `Approved deliverable v${deliverable.versionNumber} for M${milestone.sequenceNumber}: "${milestone.title}"`
          : `Rejected deliverable v${deliverable.versionNumber} for M${milestone.sequenceNumber}: "${milestone.title}"`,
      metadata: {
        milestoneId: milestone.id,
        versionNumber: deliverable.versionNumber,
        decision: input.decision,
      },
    });

    let simulatedPaymentId: string | null = null;
    let projectCompleted = false;

    if (input.decision === "approved" && project.assignedFreelancerId) {
      const referenceCode = `SIM-${now.getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;

      const [simPayment] = await tx
        .insert(simulatedPayments)
        .values({
          referenceCode,
          projectId: project.id,
          milestoneId: milestone.id,
          clientId: project.clientId,
          freelancerId: project.assignedFreelancerId,
          amountCents: milestone.agreedAmountCents,
          currency: "USD",
          status: "released_simulated",
          isSimulated: true,
          createdAt: now,
          completedAt: now,
        })
        .returning({ id: simulatedPayments.id });

      simulatedPaymentId = simPayment.id;

      await tx.insert(notifications).values({
        recipientProfileId: project.assignedFreelancerId,
        type: "simulated_payment_released",
        title: "Simulated payment recorded",
        body: `Simulated release ${referenceCode} recorded for M${milestone.sequenceNumber} ("${milestone.title}") on "${project.title}".`,
        actionUrl: `/projects/${project.id}/history`,
      });

      await tx.insert(projectActivityLogs).values({
        projectId: project.id,
        actorProfileId: clientProfileId,
        eventType: "simulated_payment.released",
        entityType: "simulated_payment",
        entityId: simPayment.id,
        summary: `Simulated payment ${referenceCode} recorded for M${milestone.sequenceNumber} (academic simulation — no real funds transferred)`,
        metadata: {
          milestoneId: milestone.id,
          amountCents: milestone.agreedAmountCents,
          referenceCode,
          isSimulated: true,
        },
      });

      const allMilestones = await tx
        .select({ id: milestones.id, status: milestones.status })
        .from(milestones)
        .where(eq(milestones.projectId, project.id));

      if (
        allMilestones.length > 0 &&
        allMilestones.every(
          (m) => m.id === milestone.id || m.status === "approved"
        )
      ) {
        projectCompleted = true;

        await tx
          .update(projects)
          .set({
            status: "completed",
            completedAt: now,
            updatedAt: now,
          })
          .where(eq(projects.id, project.id));

        await tx
          .update(freelancerProfiles)
          .set({
            completedProjectsCount: sql`${freelancerProfiles.completedProjectsCount} + 1`,
            updatedAt: now,
          })
          .where(eq(freelancerProfiles.profileId, project.assignedFreelancerId));

        await tx.insert(notifications).values([
          {
            recipientProfileId: project.clientId,
            type: "project_completed",
            title: "Project completed",
            body: `All milestones on "${project.title}" have been approved. You can now leave a review for the freelancer.`,
            actionUrl: `/projects/${project.id}/workspace`,
          },
          {
            recipientProfileId: project.assignedFreelancerId,
            type: "project_completed",
            title: "Project completed",
            body: `All milestones on "${project.title}" have been approved and recorded in your project history.`,
            actionUrl: `/projects/${project.id}/history`,
          },
        ]);

        await tx.insert(projectActivityLogs).values({
          projectId: project.id,
          actorProfileId: clientProfileId,
          eventType: "project.completed",
          entityType: "project",
          entityId: project.id,
          summary: `All milestones approved — "${project.title}" marked completed`,
          metadata: { milestoneCount: allMilestones.length },
        });
      }
    }

    return {
      projectId: project.id,
      milestoneId: milestone.id,
      decision: input.decision,
      simulatedPaymentId,
      projectCompleted,
    };
  });
}
