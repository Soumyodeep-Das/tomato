import "server-only";

import { and, eq, inArray } from "drizzle-orm";
import type { SubmitProposalInput } from "@/lib/validations/proposal";
import { getDb } from "@/server/db";
import {
  notifications,
  projectActivityLogs,
  projects,
  proposalMilestones,
  proposals,
} from "@/server/db/schema";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
  NotFoundError,
} from "@/server/errors";

export async function submitProposal(
  freelancerProfileId: string,
  freelancerName: string,
  input: SubmitProposalInput
) {
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [project] = await tx
        .select({
          id: projects.id,
          title: projects.title,
          clientId: projects.clientId,
          status: projects.status,
        })
        .from(projects)
        .where(eq(projects.id, input.projectId))
        .for("update")
        .limit(1);

      if (!project) {
        throw new NotFoundError("Project not found.");
      }

      if (project.status !== "open") {
        throw new InvalidStateTransitionError(
          "Proposals can only be submitted to open projects."
        );
      }

      const [existingActive] = await tx
        .select({ id: proposals.id })
        .from(proposals)
        .where(
          and(
            eq(proposals.projectId, input.projectId),
            eq(proposals.freelancerId, freelancerProfileId),
            inArray(proposals.status, ["pending", "accepted"])
          )
        )
        .limit(1);

      if (existingActive) {
        throw new ConflictError(
          "You already have an active proposal on this project."
        );
      }

      const [created] = await tx
        .insert(proposals)
        .values({
          projectId: input.projectId,
          freelancerId: freelancerProfileId,
          coverLetter: input.coverLetter,
          proposedPriceCents: input.proposedPriceCents,
          estimatedDurationDays: input.estimatedDurationDays,
          status: "pending",
        })
        .returning({ id: proposals.id });

      await tx.insert(proposalMilestones).values(
        input.milestones.map((ms, idx) => ({
          proposalId: created.id,
          sequenceNumber: idx + 1,
          title: ms.title,
          description: ms.description,
          amountCents: ms.amountCents,
          dueDaysOffset: ms.dueDaysOffset,
        }))
      );

      await tx.insert(notifications).values({
        recipientProfileId: project.clientId,
        type: "proposal_received",
        title: "New proposal received",
        body: `${freelancerName} submitted a proposal on "${project.title}".`,
        actionUrl: `/client/projects/${project.id}/proposals`,
      });

      await tx.insert(projectActivityLogs).values({
        projectId: project.id,
        actorProfileId: freelancerProfileId,
        eventType: "proposal.submitted",
        entityType: "proposal",
        entityId: created.id,
        summary: `${freelancerName} submitted a proposal`,
        metadata: {
          proposedPriceCents: input.proposedPriceCents,
          milestoneCount: input.milestones.length,
        },
      });

      return created;
    });
  } catch (err) {
    // Handle DB partial unique index race condition cleanly
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "23505"
    ) {
      throw new ConflictError(
        "You already have an active proposal on this project."
      );
    }
    throw err;
  }
}

export async function withdrawProposal(
  freelancerProfileId: string,
  proposalId: string
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [proposal] = await tx
      .select()
      .from(proposals)
      .where(eq(proposals.id, proposalId))
      .for("update")
      .limit(1);

    if (!proposal) {
      throw new NotFoundError("Proposal not found.");
    }

    if (proposal.freelancerId !== freelancerProfileId) {
      throw new ForbiddenError(
        "Only the submitting freelancer can withdraw this proposal."
      );
    }

    if (proposal.status !== "pending") {
      throw new InvalidStateTransitionError(
        "Only pending proposals can be withdrawn."
      );
    }

    await tx
      .update(proposals)
      .set({
        status: "withdrawn",
        updatedAt: new Date(),
      })
      .where(eq(proposals.id, proposalId));

    await tx.insert(projectActivityLogs).values({
      projectId: proposal.projectId,
      actorProfileId: freelancerProfileId,
      eventType: "proposal.withdrawn",
      entityType: "proposal",
      entityId: proposalId,
      summary: "Freelancer withdrew a pending proposal",
    });

    return { projectId: proposal.projectId };
  });
}
