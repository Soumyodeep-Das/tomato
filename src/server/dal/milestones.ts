import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { computeMilestoneProgressPercent } from "@/server/dal/client-dashboard";
import { getDb } from "@/server/db";
import {
  deliverables,
  milestones,
  profiles,
  projectActivityLogs,
  projects,
  reviews,
  simulatedPayments,
} from "@/server/db/schema";

export const getProjectWorkspaceData = cache(
  async (projectId: string, callerProfileId: string) => {
    const db = getDb();

    const [project] = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status,
        clientId: projects.clientId,
        assignedFreelancerId: projects.assignedFreelancerId,
        deadline: projects.deadline,
        completedAt: projects.completedAt,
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

    const [
      clientProfileRow,
      freelancerProfileRow,
      milestoneRows,
      deliverableRows,
      paymentRows,
      activityRows,
      reviewRows,
    ] = await Promise.all([
      db
        .select({ fullName: profiles.fullName })
        .from(profiles)
        .where(eq(profiles.id, project.clientId))
        .limit(1),
      project.assignedFreelancerId
        ? db
            .select({ fullName: profiles.fullName })
            .from(profiles)
            .where(eq(profiles.id, project.assignedFreelancerId))
            .limit(1)
        : Promise.resolve([]),
      db
        .select()
        .from(milestones)
        .where(eq(milestones.projectId, projectId))
        .orderBy(asc(milestones.sequenceNumber)),
      db
        .select({
          id: deliverables.id,
          milestoneId: deliverables.milestoneId,
          versionNumber: deliverables.versionNumber,
          status: deliverables.status,
          submittedAt: deliverables.submittedAt,
        })
        .from(deliverables)
        .where(eq(deliverables.projectId, projectId))
        .orderBy(desc(deliverables.versionNumber)),
      db
        .select({
          milestoneId: simulatedPayments.milestoneId,
          amountCents: simulatedPayments.amountCents,
          status: simulatedPayments.status,
          referenceCode: simulatedPayments.referenceCode,
        })
        .from(simulatedPayments)
        .where(eq(simulatedPayments.projectId, projectId)),
      db
        .select({
          id: projectActivityLogs.id,
          eventType: projectActivityLogs.eventType,
          summary: projectActivityLogs.summary,
          createdAt: projectActivityLogs.createdAt,
          actorName: profiles.fullName,
        })
        .from(projectActivityLogs)
        .innerJoin(
          profiles,
          eq(projectActivityLogs.actorProfileId, profiles.id)
        )
        .where(eq(projectActivityLogs.projectId, projectId))
        .orderBy(desc(projectActivityLogs.createdAt))
        .limit(15),
      db
        .select({ id: reviews.id, rating: reviews.rating })
        .from(reviews)
        .where(eq(reviews.projectId, projectId))
        .limit(1),
    ]);

    const latestDeliverableByMilestone = new Map<
      string,
      (typeof deliverableRows)[number]
    >();
    const deliverableCountByMilestone = new Map<string, number>();

    for (const d of deliverableRows) {
      deliverableCountByMilestone.set(
        d.milestoneId,
        (deliverableCountByMilestone.get(d.milestoneId) ?? 0) + 1
      );
      if (!latestDeliverableByMilestone.has(d.milestoneId)) {
        latestDeliverableByMilestone.set(d.milestoneId, d);
      }
    }

    const paymentByMilestone = new Map(
      paymentRows.map((p) => [p.milestoneId, p])
    );

    const totalAgreedCents = milestoneRows.reduce(
      (sum, m) => sum + m.agreedAmountCents,
      0
    );
    const totalReleasedSimulatedCents = paymentRows
      .filter((p) => p.status === "released_simulated")
      .reduce((sum, p) => sum + p.amountCents, 0);

    const approvedCount = milestoneRows.filter(
      (m) => m.status === "approved"
    ).length;

    return {
      found: true as const,
      isParticipant: true as const,
      isOwner,
      isAssignedFreelancer,
      project: {
        ...project,
        clientName: clientProfileRow[0]?.fullName ?? "Client",
        freelancerName: freelancerProfileRow[0]?.fullName ?? "Freelancer",
      },
      milestones: milestoneRows.map((m) => ({
        ...m,
        latestDeliverable: latestDeliverableByMilestone.get(m.id) ?? null,
        deliverableCount: deliverableCountByMilestone.get(m.id) ?? 0,
        simulatedPayment: paymentByMilestone.get(m.id) ?? null,
      })),
      progress: {
        totalCount: milestoneRows.length,
        approvedCount,
        pendingReviewCount: milestoneRows.filter(
          (m) => m.status === "submitted"
        ).length,
        progressPercent: computeMilestoneProgressPercent(
          approvedCount,
          milestoneRows.length
        ),
        totalAgreedCents,
        totalReleasedSimulatedCents,
      },
      activities: activityRows,
      hasReview: Boolean(reviewRows[0]),
    };
  }
);
