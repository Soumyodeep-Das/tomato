import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import {
  milestones,
  profiles,
  projectActivityLogs,
  projects,
  reviews,
  simulatedPayments,
} from "@/server/db/schema";

export const getRoleSimulatedPayments = cache(
  async (profileId: string, role: "client" | "freelancer") => {
    const db = getDb();
    const filterCol =
      role === "client"
        ? eq(simulatedPayments.clientId, profileId)
        : eq(simulatedPayments.freelancerId, profileId);

    const rows = await db
      .select({
        id: simulatedPayments.id,
        referenceCode: simulatedPayments.referenceCode,
        projectId: simulatedPayments.projectId,
        projectTitle: projects.title,
        milestoneId: simulatedPayments.milestoneId,
        milestoneTitle: milestones.title,
        milestoneSequence: milestones.sequenceNumber,
        clientId: simulatedPayments.clientId,
        freelancerId: simulatedPayments.freelancerId,
        amountCents: simulatedPayments.amountCents,
        currency: simulatedPayments.currency,
        status: simulatedPayments.status,
        isSimulated: simulatedPayments.isSimulated,
        createdAt: simulatedPayments.createdAt,
        completedAt: simulatedPayments.completedAt,
      })
      .from(simulatedPayments)
      .innerJoin(projects, eq(simulatedPayments.projectId, projects.id))
      .innerJoin(milestones, eq(simulatedPayments.milestoneId, milestones.id))
      .where(filterCol)
      .orderBy(desc(simulatedPayments.createdAt));

    const totalReleasedCents = rows
      .filter((r) => r.status === "released_simulated")
      .reduce((acc, r) => acc + r.amountCents, 0);

    return {
      records: rows,
      totalReleasedCents,
      releasedCount: rows.filter((r) => r.status === "released_simulated")
        .length,
    };
  }
);

export const getProjectHistoryData = cache(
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
      clientRow,
      freelancerRow,
      milestoneRows,
      paymentRows,
      reviewRow,
      activityRows,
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
          id: simulatedPayments.id,
          referenceCode: simulatedPayments.referenceCode,
          milestoneId: simulatedPayments.milestoneId,
          milestoneTitle: milestones.title,
          milestoneSequence: milestones.sequenceNumber,
          amountCents: simulatedPayments.amountCents,
          currency: simulatedPayments.currency,
          status: simulatedPayments.status,
          isSimulated: simulatedPayments.isSimulated,
          createdAt: simulatedPayments.createdAt,
          completedAt: simulatedPayments.completedAt,
        })
        .from(simulatedPayments)
        .innerJoin(milestones, eq(simulatedPayments.milestoneId, milestones.id))
        .where(eq(simulatedPayments.projectId, projectId))
        .orderBy(asc(milestones.sequenceNumber)),
      db
        .select()
        .from(reviews)
        .where(eq(reviews.projectId, projectId))
        .limit(1),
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
        .limit(50),
    ]);

    return {
      found: true as const,
      isParticipant: true as const,
      isOwner,
      project: {
        ...project,
        clientName: clientRow[0]?.fullName ?? "Client",
        freelancerName: freelancerRow[0]?.fullName ?? "Freelancer",
      },
      milestones: milestoneRows,
      simulatedPayments: paymentRows,
      review: reviewRow[0] ?? null,
      activities: activityRows,
    };
  }
);
