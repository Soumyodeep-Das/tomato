import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import {
  deliverableAttachments,
  deliverableReviews,
  deliverables,
  milestones,
  profiles,
  projects,
  simulatedPayments,
} from "@/server/db/schema";

export const getMilestoneWorkbenchData = cache(
  async (projectId: string, milestoneId: string, callerProfileId: string) => {
    const db = getDb();

    const [project] = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status,
        clientId: projects.clientId,
        assignedFreelancerId: projects.assignedFreelancerId,
      })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) {
      return { found: false as const, isParticipant: false as const };
    }

    const isOwner = project.clientId === callerProfileId;
    const isAssignedFreelancer =
      project.assignedFreelancerId === callerProfileId;

    if (!isOwner && !isAssignedFreelancer) {
      return { found: true as const, isParticipant: false as const };
    }

    const [milestone] = await db
      .select()
      .from(milestones)
      .where(
        and(eq(milestones.id, milestoneId), eq(milestones.projectId, projectId))
      )
      .limit(1);

    if (!milestone) {
      return { found: false as const, isParticipant: true as const };
    }

    const [predecessorRows, deliverableRows, simPaymentRows] = await Promise.all([
      milestone.dependsOnMilestoneId
        ? db
            .select({
              id: milestones.id,
              sequenceNumber: milestones.sequenceNumber,
              title: milestones.title,
              status: milestones.status,
            })
            .from(milestones)
            .where(eq(milestones.id, milestone.dependsOnMilestoneId))
            .limit(1)
        : Promise.resolve([]),

      db
        .select()
        .from(deliverables)
        .where(eq(deliverables.milestoneId, milestone.id))
        .orderBy(desc(deliverables.versionNumber)),

      db
        .select()
        .from(simulatedPayments)
        .where(eq(simulatedPayments.milestoneId, milestone.id))
        .limit(1),
    ]);

    const deliverableIds = deliverableRows.map((d) => d.id);
    const [attachmentRows, reviewRows] =
      deliverableIds.length > 0
        ? await Promise.all([
            db
              .select()
              .from(deliverableAttachments)
              .where(inArray(deliverableAttachments.deliverableId, deliverableIds)),
            db
              .select({
                id: deliverableReviews.id,
                deliverableId: deliverableReviews.deliverableId,
                decision: deliverableReviews.decision,
                feedback: deliverableReviews.feedback,
                reviewedAt: deliverableReviews.reviewedAt,
                reviewerName: profiles.fullName,
              })
              .from(deliverableReviews)
              .innerJoin(
                profiles,
                eq(deliverableReviews.reviewerClientId, profiles.id)
              )
              .where(inArray(deliverableReviews.deliverableId, deliverableIds)),
          ])
        : [[], []];

    const attachmentsByDeliverable = new Map<string, typeof attachmentRows>();
    for (const att of attachmentRows) {
      const list = attachmentsByDeliverable.get(att.deliverableId) ?? [];
      list.push(att);
      attachmentsByDeliverable.set(att.deliverableId, list);
    }

    const reviewByDeliverable = new Map(
      reviewRows.map((r) => [r.deliverableId, r])
    );

    const predecessor = predecessorRows[0] ?? null;
    const isBlockedByDependency = Boolean(
      predecessor && predecessor.status !== "approved"
    );

    return {
      found: true as const,
      isParticipant: true as const,
      isOwner,
      isAssignedFreelancer,
      project,
      milestone,
      predecessor,
      isBlockedByDependency,
      simulatedPayment: simPaymentRows[0] ?? null,
      deliverables: deliverableRows.map((d) => ({
        ...d,
        attachments: attachmentsByDeliverable.get(d.id) ?? [],
        review: reviewByDeliverable.get(d.id) ?? null,
      })),
    };
  }
);
