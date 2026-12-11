import "server-only";

import { and, asc, desc, eq, inArray, type SQL } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import {
  categories,
  projects,
  proposalMilestones,
  proposals,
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
