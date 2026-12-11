import "server-only";

import { and, asc, count, desc, eq, inArray, type SQL } from "drizzle-orm";
import { cache } from "react";
import { computeMilestoneProgressPercent } from "@/server/dal/client-dashboard";
import { getDb } from "@/server/db";
import {
  categories,
  clientProfiles,
  freelancerProfiles,
  freelancerSkills,
  milestones,
  profiles,
  projects,
  proposalMilestones,
  proposals,
  skills,
} from "@/server/db/schema";

export const getActiveProposalForProject = cache(
  async (freelancerId: string, projectId: string) => {
    const db = getDb();
    const [row] = await db
      .select({
        id: proposals.id,
        status: proposals.status,
      })
      .from(proposals)
      .where(
        and(
          eq(proposals.projectId, projectId),
          eq(proposals.freelancerId, freelancerId),
          inArray(proposals.status, ["pending", "accepted"])
        )
      )
      .limit(1);
    return row ?? null;
  }
);

export const getFreelancerProposals = cache(
  async (
    freelancerId: string,
    statusFilter?: "all" | "pending" | "accepted" | "rejected" | "withdrawn"
  ) => {
    const db = getDb();
    const conds: SQL[] = [eq(proposals.freelancerId, freelancerId)];
    if (statusFilter && statusFilter !== "all") {
      conds.push(eq(proposals.status, statusFilter));
    }

    const rows = await db
      .select({
        id: proposals.id,
        projectId: proposals.projectId,
        coverLetter: proposals.coverLetter,
        proposedPriceCents: proposals.proposedPriceCents,
        estimatedDurationDays: proposals.estimatedDurationDays,
        status: proposals.status,
        submittedAt: proposals.submittedAt,
        respondedAt: proposals.respondedAt,
        projectTitle: projects.title,
        projectStatus: projects.status,
        projectDeadline: projects.deadline,
        categoryName: categories.name,
      })
      .from(proposals)
      .innerJoin(projects, eq(proposals.projectId, projects.id))
      .innerJoin(categories, eq(projects.categoryId, categories.id))
      .where(and(...conds))
      .orderBy(desc(proposals.submittedAt));

    if (rows.length === 0) return [];

    const proposalIds = rows.map((r) => r.id);
    const msRows = await db
      .select()
      .from(proposalMilestones)
      .where(inArray(proposalMilestones.proposalId, proposalIds))
      .orderBy(asc(proposalMilestones.sequenceNumber));

    const msMap = new Map<string, typeof msRows>();
    for (const ms of msRows) {
      const list = msMap.get(ms.proposalId) ?? [];
      list.push(ms);
      msMap.set(ms.proposalId, list);
    }

    return rows.map((r) => ({
      ...r,
      milestones: msMap.get(r.id) ?? [],
    }));
  }
);

export const getProjectProposalsForClient = cache(
  async (projectId: string, clientId: string) => {
    const db = getDb();

    const [project] = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status,
        clientId: projects.clientId,
        budgetType: projects.budgetType,
        budgetMinCents: projects.budgetMinCents,
        budgetMaxCents: projects.budgetMaxCents,
        deadline: projects.deadline,
        acceptedProposalId: projects.acceptedProposalId,
      })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) return { project: null, isOwner: false, proposals: [] };
    if (project.clientId !== clientId) {
      return { project, isOwner: false, proposals: [] };
    }

    const proposalRows = await db
      .select({
        id: proposals.id,
        freelancerId: proposals.freelancerId,
        coverLetter: proposals.coverLetter,
        proposedPriceCents: proposals.proposedPriceCents,
        estimatedDurationDays: proposals.estimatedDurationDays,
        status: proposals.status,
        submittedAt: proposals.submittedAt,
        freelancerName: profiles.fullName,
        headline: freelancerProfiles.headline,
        experienceLevel: freelancerProfiles.experienceLevel,
        ratingAvg: freelancerProfiles.ratingAvg,
        reviewsCount: freelancerProfiles.reviewsCount,
        completedProjectsCount: freelancerProfiles.completedProjectsCount,
      })
      .from(proposals)
      .innerJoin(
        freelancerProfiles,
        eq(proposals.freelancerId, freelancerProfiles.profileId)
      )
      .innerJoin(profiles, eq(freelancerProfiles.profileId, profiles.id))
      .where(eq(proposals.projectId, projectId))
      .orderBy(desc(proposals.submittedAt));

    if (proposalRows.length === 0) {
      return { project, isOwner: true, proposals: [] };
    }

    const propIds = proposalRows.map((p) => p.id);
    const freelancerIds = [...new Set(proposalRows.map((p) => p.freelancerId))];

    const [msRows, skillRows] = await Promise.all([
      db
        .select()
        .from(proposalMilestones)
        .where(inArray(proposalMilestones.proposalId, propIds))
        .orderBy(asc(proposalMilestones.sequenceNumber)),
      db
        .select({
          freelancerId: freelancerSkills.freelancerId,
          name: skills.name,
        })
        .from(freelancerSkills)
        .innerJoin(skills, eq(freelancerSkills.skillId, skills.id))
        .where(inArray(freelancerSkills.freelancerId, freelancerIds)),
    ]);

    const msMap = new Map<string, typeof msRows>();
    for (const m of msRows) {
      const list = msMap.get(m.proposalId) ?? [];
      list.push(m);
      msMap.set(m.proposalId, list);
    }

    const skillsMap = new Map<string, string[]>();
    for (const s of skillRows) {
      const list = skillsMap.get(s.freelancerId) ?? [];
      list.push(s.name);
      skillsMap.set(s.freelancerId, list);
    }

    return {
      project,
      isOwner: true,
      proposals: proposalRows.map((p) => ({
        ...p,
        milestones: msMap.get(p.id) ?? [],
        skills: skillsMap.get(p.freelancerId) ?? [],
      })),
    };
  }
);

export const getFreelancerAssignedProjects = cache(
  async (freelancerId: string) => {
    const db = getDb();

    const rows = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status,
        deadline: projects.deadline,
        categoryName: categories.name,
        clientName: profiles.fullName,
        companyName: clientProfiles.companyName,
      })
      .from(projects)
      .innerJoin(categories, eq(projects.categoryId, categories.id))
      .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.profileId))
      .innerJoin(profiles, eq(clientProfiles.profileId, profiles.id))
      .where(eq(projects.assignedFreelancerId, freelancerId))
      .orderBy(desc(projects.updatedAt));

    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const msRows = await db
      .select({
        projectId: milestones.projectId,
        status: milestones.status,
        cnt: count(),
      })
      .from(milestones)
      .where(inArray(milestones.projectId, ids))
      .groupBy(milestones.projectId, milestones.status);

    const msMap = new Map<string, { total: number; approved: number }>();
    for (const m of msRows) {
      const prev = msMap.get(m.projectId) ?? { total: 0, approved: 0 };
      prev.total += m.cnt;
      if (m.status === "approved") prev.approved += m.cnt;
      msMap.set(m.projectId, prev);
    }

    return rows.map((r) => {
      const stats = msMap.get(r.id) ?? { total: 0, approved: 0 };
      return {
        ...r,
        totalMilestones: stats.total,
        approvedMilestones: stats.approved,
        progressPercent: computeMilestoneProgressPercent(
          stats.approved,
          stats.total
        ),
      };
    });
  }
);
