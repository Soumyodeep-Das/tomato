import "server-only";

import { and, asc, eq, ne } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  milestones,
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

export async function acceptProposal(
  clientProfileId: string,
  proposalId: string
) {
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [proposal] = await tx
        .select()
        .from(proposals)
        .where(eq(proposals.id, proposalId))
        .for("update")
        .limit(1);

      if (!proposal) {
        throw new NotFoundError("Proposal not found.");
      }

      const [project] = await tx
        .select()
        .from(projects)
        .where(eq(projects.id, proposal.projectId))
        .for("update")
        .limit(1);

      if (!project) {
        throw new NotFoundError("Project not found.");
      }

      if (project.clientId !== clientProfileId) {
        throw new ForbiddenError(
          "Only the project owner can accept a proposal."
        );
      }

      if (project.status !== "open" || project.acceptedProposalId) {
        throw new InvalidStateTransitionError(
          "This project is no longer open for proposal acceptance."
        );
      }

      if (proposal.status !== "pending") {
        throw new InvalidStateTransitionError(
          "Only pending proposals can be accepted."
        );
      }

      const now = new Date();

      await tx
        .update(proposals)
        .set({
          status: "accepted",
          respondedAt: now,
          updatedAt: now,
        })
        .where(eq(proposals.id, proposalId));

      const rejectedOthers = await tx
        .update(proposals)
        .set({
          status: "rejected",
          respondedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(proposals.projectId, project.id),
            ne(proposals.id, proposalId),
            eq(proposals.status, "pending")
          )
        )
        .returning({ freelancerId: proposals.freelancerId });

      await tx
        .update(projects)
        .set({
          status: "in_progress",
          assignedFreelancerId: proposal.freelancerId,
          acceptedProposalId: proposal.id,
          updatedAt: now,
        })
        .where(eq(projects.id, project.id));

      const proposedMilestones = await tx
        .select()
        .from(proposalMilestones)
        .where(eq(proposalMilestones.proposalId, proposal.id))
        .orderBy(asc(proposalMilestones.sequenceNumber));

      const milestoneTemplates =
        proposedMilestones.length > 0
          ? proposedMilestones
          : [
              {
                sequenceNumber: 1,
                title: "Final Project Delivery",
                description:
                  "Complete all agreed scope requirements for this project.",
                amountCents: proposal.proposedPriceCents,
                dueDaysOffset: proposal.estimatedDurationDays,
              },
            ];

      let previousMilestoneId: string | null = null;
      for (let i = 0; i < milestoneTemplates.length; i += 1) {
        const tmpl = milestoneTemplates[i];
        const deadline = tmpl.dueDaysOffset
          ? new Date(now.getTime() + tmpl.dueDaysOffset * 86_400_000)
          : project.deadline;

        const insertedRows: Array<{ id: string }> = await tx
          .insert(milestones)
          .values({
            projectId: project.id,
            title: tmpl.title,
            description: tmpl.description,
            agreedAmountCents: tmpl.amountCents,
            deadline,
            sequenceNumber: i + 1,
            dependsOnMilestoneId: previousMilestoneId,
            status: "pending",
          })
          .returning({ id: milestones.id });

        previousMilestoneId = insertedRows[0].id;
      }

      const notificationRows = [
        {
          recipientProfileId: proposal.freelancerId,
          type: "proposal_accepted" as const,
          title: "Proposal accepted",
          body: `Your proposal for "${project.title}" was accepted. Milestones are now active.`,
          actionUrl: `/projects/${project.id}/workspace`,
        },
        ...rejectedOthers.map((r) => ({
          recipientProfileId: r.freelancerId,
          type: "proposal_rejected" as const,
          title: "Proposal not selected",
          body: `Another proposal was accepted for "${project.title}".`,
          actionUrl: "/freelancer/proposals",
        })),
      ];

      await tx.insert(notifications).values(notificationRows);

      await tx.insert(projectActivityLogs).values({
        projectId: project.id,
        actorProfileId: clientProfileId,
        eventType: "proposal.accepted",
        entityType: "proposal",
        entityId: proposal.id,
        summary: `Accepted proposal and initialized ${milestoneTemplates.length} milestone(s)`,
        metadata: {
          freelancerId: proposal.freelancerId,
          agreedPriceCents: proposal.proposedPriceCents,
        },
      });

      return {
        projectId: project.id,
        acceptedProposalId: proposal.id,
        assignedFreelancerId: proposal.freelancerId,
        milestoneCount: milestoneTemplates.length,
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
        "A proposal has already been accepted for this project."
      );
    }
    throw err;
  }
}

export async function rejectProposal(
  clientProfileId: string,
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

    const [project] = await tx
      .select({
        id: projects.id,
        title: projects.title,
        clientId: projects.clientId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, proposal.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }

    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can reject proposals."
      );
    }

    if (project.status !== "open") {
      throw new InvalidStateTransitionError(
        "Proposals can only be rejected while the project is open."
      );
    }

    if (proposal.status !== "pending") {
      throw new InvalidStateTransitionError(
        "Only pending proposals can be rejected."
      );
    }

    const now = new Date();
    await tx
      .update(proposals)
      .set({
        status: "rejected",
        respondedAt: now,
        updatedAt: now,
      })
      .where(eq(proposals.id, proposalId));

    await tx.insert(notifications).values({
      recipientProfileId: proposal.freelancerId,
      type: "proposal_rejected",
      title: "Proposal declined",
      body: `Your proposal for "${project.title}" was declined by the client.`,
      actionUrl: "/freelancer/proposals",
    });

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType: "proposal.rejected",
      entityType: "proposal",
      entityId: proposal.id,
      summary: "Client declined a pending proposal",
    });

    return { projectId: project.id };
  });
}
