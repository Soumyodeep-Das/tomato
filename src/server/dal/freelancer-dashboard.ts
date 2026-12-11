import "server-only";

import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { cache } from "react";
import { calculateFreelancerProfileCompletion } from "@/lib/validations/profile";
import { computeMilestoneProgressPercent } from "@/server/dal/client-dashboard";
import { getFullProfileById } from "@/server/dal/profiles";
import { getDb } from "@/server/db";
import {
  bookmarks,
  categories,
  milestones,
  projects,
  proposals,
  simulatedPayments,
} from "@/server/db/schema";

export interface FreelancerDashboardKpis {
  activeProjectsCount: number;
  completedProjectsCount: number;
  pendingProposalsCount: number;
  actionRequiredMilestonesCount: number;
  totalEarnedSimulatedCents: number;
}

export interface FreelancerActionMilestone {
  milestoneId: string;
  milestoneTitle: string;
  projectId: string;
  projectTitle: string;
  status: "pending" | "rejected";
  deadline: Date;
  agreedAmountCents: number;
  sequenceNumber: number;
  isBlockedByDependency: boolean;
}

export interface FreelancerActiveProject {
  id: string;
  title: string;
  deadline: Date;
  totalMilestones: number;
  approvedMilestones: number;
  progressPercent: number;
}

export interface FreelancerBookmarkedPreview {
  projectId: string;
  title: string;
  categoryName: string;
  budgetType: "fixed" | "hourly";
  budgetMinCents: number;
  budgetMaxCents: number;
  deadline: Date;
  status: "draft" | "open" | "in_progress" | "completed" | "closed";
}

export interface FreelancerDashboardData {
  availabilityStatus: "available" | "busy" | "unavailable";
  profileCompletionPercentage: number;
  missingProfileItems: string[];
  kpis: FreelancerDashboardKpis;
  actionMilestones: FreelancerActionMilestone[];
  activeProjects: FreelancerActiveProject[];
  bookmarkedProjects: FreelancerBookmarkedPreview[];
}

export const getFreelancerDashboardData = cache(
  async (freelancerProfileId: string): Promise<FreelancerDashboardData> => {
    const db = getDb();

    const [
      fullProfile,
      assignedProjectRows,
      proposalCountRows,
      simEarnedRows,
      bookmarkedRows,
    ] = await Promise.all([
      getFullProfileById(freelancerProfileId),

      db
        .select({
          id: projects.id,
          title: projects.title,
          status: projects.status,
          deadline: projects.deadline,
        })
        .from(projects)
        .where(eq(projects.assignedFreelancerId, freelancerProfileId))
        .orderBy(desc(projects.updatedAt)),

      db
        .select({
          status: proposals.status,
          cnt: count(),
        })
        .from(proposals)
        .where(eq(proposals.freelancerId, freelancerProfileId))
        .groupBy(proposals.status),

      db
        .select({
          totalCents: sql<number>`COALESCE(SUM(${simulatedPayments.amountCents}), 0)::int`,
        })
        .from(simulatedPayments)
        .where(
          and(
            eq(simulatedPayments.freelancerId, freelancerProfileId),
            eq(simulatedPayments.status, "released_simulated")
          )
        ),

      db
        .select({
          projectId: projects.id,
          title: projects.title,
          categoryName: categories.name,
          budgetType: projects.budgetType,
          budgetMinCents: projects.budgetMinCents,
          budgetMaxCents: projects.budgetMaxCents,
          deadline: projects.deadline,
          status: projects.status,
        })
        .from(bookmarks)
        .innerJoin(projects, eq(bookmarks.projectId, projects.id))
        .innerJoin(categories, eq(projects.categoryId, categories.id))
        .where(eq(bookmarks.freelancerId, freelancerProfileId))
        .orderBy(desc(bookmarks.createdAt))
        .limit(4),
    ]);

    const inProgressProjects = assignedProjectRows.filter(
      (p) => p.status === "in_progress"
    );
    const completedCount = assignedProjectRows.filter(
      (p) => p.status === "completed"
    ).length;

    const pendingProposalsCount =
      proposalCountRows.find((r) => r.status === "pending")?.cnt ?? 0;

    const inProgressIds = inProgressProjects.map((p) => p.id);
    const activeProjects: FreelancerActiveProject[] = [];
    const actionMilestones: FreelancerActionMilestone[] = [];

    if (inProgressIds.length > 0) {
      const milestoneRows = await db
        .select({
          id: milestones.id,
          projectId: milestones.projectId,
          title: milestones.title,
          status: milestones.status,
          deadline: milestones.deadline,
          agreedAmountCents: milestones.agreedAmountCents,
          sequenceNumber: milestones.sequenceNumber,
          dependsOnMilestoneId: milestones.dependsOnMilestoneId,
        })
        .from(milestones)
        .where(inArray(milestones.projectId, inProgressIds));

      const statusByMilestoneId = new Map(
        milestoneRows.map((m) => [m.id, m.status])
      );
      const projectTitleById = new Map(
        inProgressProjects.map((p) => [p.id, p.title])
      );

      for (const proj of inProgressProjects) {
        const projMilestones = milestoneRows.filter(
          (m) => m.projectId === proj.id
        );
        const approvedCount = projMilestones.filter(
          (m) => m.status === "approved"
        ).length;

        activeProjects.push({
          id: proj.id,
          title: proj.title,
          deadline: proj.deadline,
          totalMilestones: projMilestones.length,
          approvedMilestones: approvedCount,
          progressPercent: computeMilestoneProgressPercent(
            approvedCount,
            projMilestones.length
          ),
        });
      }

      for (const ms of milestoneRows) {
        if (ms.status === "pending" || ms.status === "rejected") {
          const depStatus = ms.dependsOnMilestoneId
            ? statusByMilestoneId.get(ms.dependsOnMilestoneId)
            : "approved";
          const isBlocked = Boolean(
            ms.dependsOnMilestoneId && depStatus !== "approved"
          );

          actionMilestones.push({
            milestoneId: ms.id,
            milestoneTitle: ms.title,
            projectId: ms.projectId,
            projectTitle: projectTitleById.get(ms.projectId) ?? "Project",
            status: ms.status,
            deadline: ms.deadline,
            agreedAmountCents: ms.agreedAmountCents,
            sequenceNumber: ms.sequenceNumber,
            isBlockedByDependency: isBlocked,
          });
        }
      }

      actionMilestones.sort((a, b) => {
        if (a.status === "rejected" && b.status !== "rejected") return -1;
        if (b.status === "rejected" && a.status !== "rejected") return 1;
        return a.deadline.getTime() - b.deadline.getTime();
      });
    }

    const completion = calculateFreelancerProfileCompletion({
      fullName: fullProfile?.fullName,
      avatarPath: fullProfile?.avatarPath,
      headline: fullProfile?.freelancer?.headline,
      bio: fullProfile?.freelancer?.bio,
      portfolioUrl: fullProfile?.freelancer?.portfolioUrl,
      hourlyRateCents: fullProfile?.freelancer?.hourlyRateCents,
      projectRateCents: fullProfile?.freelancer?.projectRateCents,
      skillCount: fullProfile?.skills.length ?? 0,
    });

    const readyOrRevisionCount = actionMilestones.filter(
      (m) => !m.isBlockedByDependency
    ).length;

    return {
      availabilityStatus:
        fullProfile?.freelancer?.availabilityStatus ?? "available",
      profileCompletionPercentage: completion.percentage,
      missingProfileItems: completion.missingItems,
      kpis: {
        activeProjectsCount: inProgressProjects.length,
        completedProjectsCount: completedCount,
        pendingProposalsCount,
        actionRequiredMilestonesCount: readyOrRevisionCount,
        totalEarnedSimulatedCents: Number(simEarnedRows[0]?.totalCents ?? 0),
      },
      actionMilestones: actionMilestones.slice(0, 6),
      activeProjects: activeProjects.slice(0, 6),
      bookmarkedProjects: bookmarkedRows,
    };
  }
);
