import "server-only";

import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import {
  deliverables,
  freelancerProfiles,
  milestones,
  profiles,
  projects,
  proposals,
  simulatedPayments,
} from "@/server/db/schema";

export interface ClientDashboardKpis {
  openProjectsCount: number;
  inProgressProjectsCount: number;
  completedProjectsCount: number;
  pendingProposalsCount: number;
  pendingDeliverablesCount: number;
  totalReleasedSimulatedCents: number;
}

export interface ClientPendingDeliverable {
  deliverableId: string;
  milestoneId: string;
  milestoneTitle: string;
  projectId: string;
  projectTitle: string;
  versionNumber: number;
  agreedAmountCents: number;
  freelancerName: string;
  submittedAt: Date;
}

export interface ClientPendingProposal {
  proposalId: string;
  projectId: string;
  projectTitle: string;
  freelancerId: string;
  freelancerName: string;
  proposedPriceCents: number;
  estimatedDurationDays: number;
  submittedAt: Date;
}

export interface ClientProjectProgressItem {
  id: string;
  title: string;
  status: "draft" | "open" | "in_progress" | "completed" | "closed";
  deadline: Date;
  budgetMinCents: number;
  budgetMaxCents: number;
  budgetType: "fixed" | "hourly";
  totalMilestones: number;
  approvedMilestones: number;
  pendingProposals: number;
}

export interface ClientUpcomingDeadline {
  milestoneId: string;
  milestoneTitle: string;
  projectId: string;
  projectTitle: string;
  status: "pending" | "submitted" | "approved" | "rejected";
  deadline: Date;
  agreedAmountCents: number;
}

export interface ClientDashboardData {
  kpis: ClientDashboardKpis;
  pendingDeliverables: ClientPendingDeliverable[];
  pendingProposals: ClientPendingProposal[];
  activeProjects: ClientProjectProgressItem[];
  upcomingDeadlines: ClientUpcomingDeadline[];
}

/**
 * Pure helper computing milestone completion percentage safely.
 */
export function computeMilestoneProgressPercent(
  approvedCount: number,
  totalCount: number
): number {
  if (totalCount <= 0) return 0;
  return Math.min(100, Math.round((approvedCount / totalCount) * 100));
}

/**
 * Loads all KPI metrics and action queues scoped strictly to the owning clientProfileId.
 */
export const getClientDashboardData = cache(
  async (clientProfileId: string): Promise<ClientDashboardData> => {
    const db = getDb();

    const [
      projectRows,
      simSpendRows,
      pendingDeliverableRows,
      pendingProposalRows,
      upcomingDeadlineRows,
    ] = await Promise.all([
      db
        .select({
          id: projects.id,
          title: projects.title,
          status: projects.status,
          deadline: projects.deadline,
          budgetMinCents: projects.budgetMinCents,
          budgetMaxCents: projects.budgetMaxCents,
          budgetType: projects.budgetType,
        })
        .from(projects)
        .where(eq(projects.clientId, clientProfileId))
        .orderBy(desc(projects.updatedAt)),

      db
        .select({
          totalCents: sql<number>`COALESCE(SUM(${simulatedPayments.amountCents}), 0)::int`,
        })
        .from(simulatedPayments)
        .where(
          and(
            eq(simulatedPayments.clientId, clientProfileId),
            eq(simulatedPayments.status, "released_simulated")
          )
        ),

      db
        .select({
          deliverableId: deliverables.id,
          milestoneId: milestones.id,
          milestoneTitle: milestones.title,
          projectId: projects.id,
          projectTitle: projects.title,
          versionNumber: deliverables.versionNumber,
          agreedAmountCents: milestones.agreedAmountCents,
          freelancerName: profiles.fullName,
          submittedAt: deliverables.submittedAt,
        })
        .from(deliverables)
        .innerJoin(milestones, eq(deliverables.milestoneId, milestones.id))
        .innerJoin(projects, eq(deliverables.projectId, projects.id))
        .innerJoin(
          freelancerProfiles,
          eq(deliverables.submittedByFreelancerId, freelancerProfiles.profileId)
        )
        .innerJoin(profiles, eq(freelancerProfiles.profileId, profiles.id))
        .where(
          and(
            eq(projects.clientId, clientProfileId),
            eq(deliverables.status, "pending_review")
          )
        )
        .orderBy(desc(deliverables.submittedAt))
        .limit(5),

      db
        .select({
          proposalId: proposals.id,
          projectId: projects.id,
          projectTitle: projects.title,
          freelancerId: freelancerProfiles.profileId,
          freelancerName: profiles.fullName,
          proposedPriceCents: proposals.proposedPriceCents,
          estimatedDurationDays: proposals.estimatedDurationDays,
          submittedAt: proposals.submittedAt,
        })
        .from(proposals)
        .innerJoin(projects, eq(proposals.projectId, projects.id))
        .innerJoin(
          freelancerProfiles,
          eq(proposals.freelancerId, freelancerProfiles.profileId)
        )
        .innerJoin(profiles, eq(freelancerProfiles.profileId, profiles.id))
        .where(
          and(
            eq(projects.clientId, clientProfileId),
            eq(projects.status, "open"),
            eq(proposals.status, "pending")
          )
        )
        .orderBy(desc(proposals.submittedAt))
        .limit(5),

      db
        .select({
          milestoneId: milestones.id,
          milestoneTitle: milestones.title,
          projectId: projects.id,
          projectTitle: projects.title,
          status: milestones.status,
          deadline: milestones.deadline,
          agreedAmountCents: milestones.agreedAmountCents,
        })
        .from(milestones)
        .innerJoin(projects, eq(milestones.projectId, projects.id))
        .where(
          and(
            eq(projects.clientId, clientProfileId),
            eq(projects.status, "in_progress"),
            ne(milestones.status, "approved")
          )
        )
        .orderBy(asc(milestones.deadline))
        .limit(5),
    ]);

    const openProjects = projectRows.filter((p) => p.status === "open");
    const inProgressProjects = projectRows.filter(
      (p) => p.status === "in_progress"
    );
    const completedProjects = projectRows.filter(
      (p) => p.status === "completed"
    );

    const activeProjectIds = projectRows
      .filter((p) => p.status === "open" || p.status === "in_progress")
      .map((p) => p.id);

    const milestoneStatsByProject = new Map<
      string,
      { total: number; approved: number }
    >();
    const proposalStatsByProject = new Map<string, number>();
    let totalPendingProposals = 0;

    if (activeProjectIds.length > 0) {
      const [milestoneAggs, proposalAggs] = await Promise.all([
        db
          .select({
            projectId: milestones.projectId,
            status: milestones.status,
            cnt: count(),
          })
          .from(milestones)
          .where(inArray(milestones.projectId, activeProjectIds))
          .groupBy(milestones.projectId, milestones.status),

        db
          .select({
            projectId: proposals.projectId,
            cnt: count(),
          })
          .from(proposals)
          .where(
            and(
              inArray(proposals.projectId, activeProjectIds),
              eq(proposals.status, "pending")
            )
          )
          .groupBy(proposals.projectId),
      ]);

      for (const row of milestoneAggs) {
        const prev = milestoneStatsByProject.get(row.projectId) ?? {
          total: 0,
          approved: 0,
        };
        prev.total += row.cnt;
        if (row.status === "approved") {
          prev.approved += row.cnt;
        }
        milestoneStatsByProject.set(row.projectId, prev);
      }

      for (const row of proposalAggs) {
        proposalStatsByProject.set(row.projectId, row.cnt);
        totalPendingProposals += row.cnt;
      }
    }

    const activeProjects: ClientProjectProgressItem[] = projectRows
      .filter((p) => p.status === "open" || p.status === "in_progress")
      .slice(0, 6)
      .map((p) => {
        const ms = milestoneStatsByProject.get(p.id) ?? {
          total: 0,
          approved: 0,
        };
        return {
          ...p,
          totalMilestones: ms.total,
          approvedMilestones: ms.approved,
          pendingProposals: proposalStatsByProject.get(p.id) ?? 0,
        };
      });

    return {
      kpis: {
        openProjectsCount: openProjects.length,
        inProgressProjectsCount: inProgressProjects.length,
        completedProjectsCount: completedProjects.length,
        pendingProposalsCount: totalPendingProposals,
        pendingDeliverablesCount: pendingDeliverableRows.length,
        totalReleasedSimulatedCents: Number(simSpendRows[0]?.totalCents ?? 0),
      },
      pendingDeliverables: pendingDeliverableRows,
      pendingProposals: pendingProposalRows,
      activeProjects,
      upcomingDeadlines: upcomingDeadlineRows,
    };
  }
);
