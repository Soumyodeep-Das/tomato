import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  or,
  type SQL,
} from "drizzle-orm";
import { cache } from "react";
import type { ProjectDiscoveryFilters } from "@/lib/validations/project";
import { getDb } from "@/server/db";
import {
  bookmarks,
  categories,
  clientProfiles,
  milestones,
  profiles,
  projectAttachments,
  projects,
  projectSkills,
  proposals,
  skills,
} from "@/server/db/schema";

const PAGE_SIZE = 9;

export interface DiscoveryProjectCard {
  id: string;
  title: string;
  description: string;
  categoryName: string;
  categorySlug: string;
  budgetType: "fixed" | "hourly";
  budgetMinCents: number;
  budgetMaxCents: number;
  deadline: Date;
  expectedDurationDays: number;
  status: "draft" | "open" | "in_progress" | "completed" | "closed";
  publishedAt: Date | null;
  createdAt: Date;
  clientName: string;
  companyName: string | null;
  skills: Array<{ id: string; slug: string; name: string }>;
  proposalsCount: number;
  isBookmarked: boolean;
}

export async function searchPublicProjects(
  filters: ProjectDiscoveryFilters,
  callerFreelancerId?: string
) {
  const db = getDb();
  const conditions: SQL[] = [ne(projects.status, "draft")];

  if (filters.status !== "all") {
    conditions.push(eq(projects.status, filters.status));
  }

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const searchCond = or(
      ilike(projects.title, pattern),
      ilike(projects.description, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (filters.category) {
    conditions.push(eq(categories.slug, filters.category));
  }

  if (filters.budgetType !== "all") {
    conditions.push(eq(projects.budgetType, filters.budgetType));
  }

  if (filters.minBudget !== undefined) {
    conditions.push(gte(projects.budgetMaxCents, filters.minBudget));
  }

  if (filters.maxBudget !== undefined) {
    conditions.push(lte(projects.budgetMinCents, filters.maxBudget));
  }

  if (filters.skill) {
    conditions.push(
      exists(
        db
          .select({ one: projectSkills.projectId })
          .from(projectSkills)
          .innerJoin(skills, eq(projectSkills.skillId, skills.id))
          .where(
            and(
              eq(projectSkills.projectId, projects.id),
              eq(skills.slug, filters.skill)
            )
          )
      )
    );
  }

  const whereClause = and(...conditions);

  const orderByClause =
    filters.sort === "budget_desc"
      ? [desc(projects.budgetMaxCents), desc(projects.createdAt)]
      : filters.sort === "budget_asc"
        ? [asc(projects.budgetMinCents), desc(projects.createdAt)]
        : filters.sort === "deadline_asc"
          ? [asc(projects.deadline), desc(projects.createdAt)]
          : [desc(projects.publishedAt), desc(projects.createdAt)];

  const [countResult] = await db
    .select({ total: count() })
    .from(projects)
    .innerJoin(categories, eq(projects.categoryId, categories.id))
    .where(whereClause);

  const totalCount = countResult?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(filters.page, totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const rows = await db
    .select({
      id: projects.id,
      title: projects.title,
      description: projects.description,
      categoryName: categories.name,
      categorySlug: categories.slug,
      budgetType: projects.budgetType,
      budgetMinCents: projects.budgetMinCents,
      budgetMaxCents: projects.budgetMaxCents,
      deadline: projects.deadline,
      expectedDurationDays: projects.expectedDurationDays,
      status: projects.status,
      publishedAt: projects.publishedAt,
      createdAt: projects.createdAt,
      clientName: profiles.fullName,
      companyName: clientProfiles.companyName,
    })
    .from(projects)
    .innerJoin(categories, eq(projects.categoryId, categories.id))
    .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.profileId))
    .innerJoin(profiles, eq(clientProfiles.profileId, profiles.id))
    .where(whereClause)
    .orderBy(...orderByClause)
    .limit(PAGE_SIZE)
    .offset(offset);

  if (rows.length === 0) {
    return {
      items: [] as DiscoveryProjectCard[],
      totalCount,
      totalPages,
      currentPage,
    };
  }

  const projectIds = rows.map((r) => r.id);

  const [skillRows, proposalCounts, bookmarkRows] = await Promise.all([
    db
      .select({
        projectId: projectSkills.projectId,
        id: skills.id,
        slug: skills.slug,
        name: skills.name,
      })
      .from(projectSkills)
      .innerJoin(skills, eq(projectSkills.skillId, skills.id))
      .where(inArray(projectSkills.projectId, projectIds)),

    db
      .select({
        projectId: proposals.projectId,
        cnt: count(),
      })
      .from(proposals)
      .where(inArray(proposals.projectId, projectIds))
      .groupBy(proposals.projectId),

    callerFreelancerId
      ? db
          .select({ projectId: bookmarks.projectId })
          .from(bookmarks)
          .where(
            and(
              eq(bookmarks.freelancerId, callerFreelancerId),
              inArray(bookmarks.projectId, projectIds)
            )
          )
      : Promise.resolve([]),
  ]);

  const skillsMap = new Map<string, Array<{ id: string; slug: string; name: string }>>();
  for (const sr of skillRows) {
    const arr = skillsMap.get(sr.projectId) ?? [];
    arr.push({ id: sr.id, slug: sr.slug, name: sr.name });
    skillsMap.set(sr.projectId, arr);
  }

  const proposalCountMap = new Map(
    proposalCounts.map((p) => [p.projectId, p.cnt])
  );
  const bookmarkedSet = new Set(bookmarkRows.map((b) => b.projectId));

  return {
    items: rows.map((r) => ({
      ...r,
      skills: skillsMap.get(r.id) ?? [],
      proposalsCount: proposalCountMap.get(r.id) ?? 0,
      isBookmarked: bookmarkedSet.has(r.id),
    })),
    totalCount,
    totalPages,
    currentPage,
  };
}

export const getProjectDetail = cache(
  async (
    projectId: string,
    caller?: { profileId: string; role: "client" | "freelancer" } | null
  ) => {
    const db = getDb();

    const [row] = await db
      .select({
        id: projects.id,
        clientId: projects.clientId,
        categoryId: projects.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        title: projects.title,
        description: projects.description,
        budgetType: projects.budgetType,
        budgetMinCents: projects.budgetMinCents,
        budgetMaxCents: projects.budgetMaxCents,
        deadline: projects.deadline,
        expectedDurationDays: projects.expectedDurationDays,
        status: projects.status,
        assignedFreelancerId: projects.assignedFreelancerId,
        acceptedProposalId: projects.acceptedProposalId,
        publishedAt: projects.publishedAt,
        completedAt: projects.completedAt,
        closedAt: projects.closedAt,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
        clientName: profiles.fullName,
        companyName: clientProfiles.companyName,
        clientDescription: clientProfiles.description,
        clientWebsiteUrl: clientProfiles.websiteUrl,
      })
      .from(projects)
      .innerJoin(categories, eq(projects.categoryId, categories.id))
      .innerJoin(
        clientProfiles,
        eq(projects.clientId, clientProfiles.profileId)
      )
      .innerJoin(profiles, eq(clientProfiles.profileId, profiles.id))
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!row) return null;

    const isOwner = caller?.profileId === row.clientId;
    const isAssignedFreelancer =
      caller?.profileId === row.assignedFreelancerId;

    // Draft projects are strictly private to the owning client
    if (row.status === "draft" && !isOwner) {
      return null;
    }

    const [
      skillRows,
      attachmentRows,
      proposalCountRes,
      callerProposal,
      bookmarkRow,
    ] = await Promise.all([
      db
        .select({
          id: skills.id,
          slug: skills.slug,
          name: skills.name,
        })
        .from(projectSkills)
        .innerJoin(skills, eq(projectSkills.skillId, skills.id))
        .where(eq(projectSkills.projectId, projectId)),

      db
        .select({
          id: projectAttachments.id,
          fileName: projectAttachments.fileName,
          mimeType: projectAttachments.mimeType,
          fileSizeBytes: projectAttachments.fileSizeBytes,
          storagePath: projectAttachments.storagePath,
        })
        .from(projectAttachments)
        .where(eq(projectAttachments.projectId, projectId)),

      db
        .select({ cnt: count() })
        .from(proposals)
        .where(eq(proposals.projectId, projectId)),

      caller?.role === "freelancer"
        ? db
            .select({
              id: proposals.id,
              status: proposals.status,
              proposedPriceCents: proposals.proposedPriceCents,
            })
            .from(proposals)
            .where(
              and(
                eq(proposals.projectId, projectId),
                eq(proposals.freelancerId, caller.profileId)
              )
            )
            .orderBy(desc(proposals.submittedAt))
            .limit(1)
        : Promise.resolve([]),

      caller?.role === "freelancer"
        ? db
            .select({ projectId: bookmarks.projectId })
            .from(bookmarks)
            .where(
              and(
                eq(bookmarks.freelancerId, caller.profileId),
                eq(bookmarks.projectId, projectId)
              )
            )
            .limit(1)
        : Promise.resolve([]),
    ]);

    return {
      ...row,
      skills: skillRows,
      attachments: attachmentRows,
      proposalsCount: proposalCountRes[0]?.cnt ?? 0,
      callerProposal: callerProposal[0] ?? null,
      isBookmarked: Boolean(bookmarkRow[0]),
      isOwner,
      isAssignedFreelancer,
    };
  }
);

export const getClientProjects = cache(
  async (
    clientId: string,
    statusFilter?: "all" | "draft" | "open" | "in_progress" | "completed" | "closed"
  ) => {
    const db = getDb();
    const conds: SQL[] = [eq(projects.clientId, clientId)];
    if (statusFilter && statusFilter !== "all") {
      conds.push(eq(projects.status, statusFilter));
    }

    const rows = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status,
        categoryName: categories.name,
        budgetType: projects.budgetType,
        budgetMinCents: projects.budgetMinCents,
        budgetMaxCents: projects.budgetMaxCents,
        deadline: projects.deadline,
        expectedDurationDays: projects.expectedDurationDays,
        assignedFreelancerId: projects.assignedFreelancerId,
        createdAt: projects.createdAt,
      })
      .from(projects)
      .innerJoin(categories, eq(projects.categoryId, categories.id))
      .where(and(...conds))
      .orderBy(desc(projects.updatedAt));

    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const [propCounts, msCounts] = await Promise.all([
      db
        .select({
          projectId: proposals.projectId,
          cnt: count(),
        })
        .from(proposals)
        .where(
          and(
            inArray(proposals.projectId, ids),
            eq(proposals.status, "pending")
          )
        )
        .groupBy(proposals.projectId),
      db
        .select({
          projectId: milestones.projectId,
          status: milestones.status,
          cnt: count(),
        })
        .from(milestones)
        .where(inArray(milestones.projectId, ids))
        .groupBy(milestones.projectId, milestones.status),
    ]);

    const propMap = new Map(propCounts.map((p) => [p.projectId, p.cnt]));
    const msMap = new Map<string, { total: number; approved: number }>();
    for (const m of msCounts) {
      const prev = msMap.get(m.projectId) ?? { total: 0, approved: 0 };
      prev.total += m.cnt;
      if (m.status === "approved") prev.approved += m.cnt;
      msMap.set(m.projectId, prev);
    }

    return rows.map((r) => ({
      ...r,
      pendingProposalsCount: propMap.get(r.id) ?? 0,
      totalMilestones: msMap.get(r.id)?.total ?? 0,
      approvedMilestones: msMap.get(r.id)?.approved ?? 0,
    }));
  }
);

export const getFreelancerBookmarks = cache(async (freelancerId: string) => {
  const db = getDb();

  const rows = await db
    .select({
      id: projects.id,
      title: projects.title,
      description: projects.description,
      categoryName: categories.name,
      categorySlug: categories.slug,
      budgetType: projects.budgetType,
      budgetMinCents: projects.budgetMinCents,
      budgetMaxCents: projects.budgetMaxCents,
      deadline: projects.deadline,
      expectedDurationDays: projects.expectedDurationDays,
      status: projects.status,
      publishedAt: projects.publishedAt,
      createdAt: projects.createdAt,
      clientName: profiles.fullName,
      companyName: clientProfiles.companyName,
    })
    .from(bookmarks)
    .innerJoin(projects, eq(bookmarks.projectId, projects.id))
    .innerJoin(categories, eq(projects.categoryId, categories.id))
    .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.profileId))
    .innerJoin(profiles, eq(clientProfiles.profileId, profiles.id))
    .where(
      and(
        eq(bookmarks.freelancerId, freelancerId),
        ne(projects.status, "draft")
      )
    )
    .orderBy(desc(bookmarks.createdAt));

  if (rows.length === 0) return [] as DiscoveryProjectCard[];

  const ids = rows.map((r) => r.id);
  const skillRows = await db
    .select({
      projectId: projectSkills.projectId,
      id: skills.id,
      slug: skills.slug,
      name: skills.name,
    })
    .from(projectSkills)
    .innerJoin(skills, eq(projectSkills.skillId, skills.id))
    .where(inArray(projectSkills.projectId, ids));

  const skillsMap = new Map<string, Array<{ id: string; slug: string; name: string }>>();
  for (const s of skillRows) {
    const arr = skillsMap.get(s.projectId) ?? [];
    arr.push({ id: s.id, slug: s.slug, name: s.name });
    skillsMap.set(s.projectId, arr);
  }

  return rows.map((r) => ({
    ...r,
    skills: skillsMap.get(r.id) ?? [],
    proposalsCount: 0,
    isBookmarked: true,
  }));
});
