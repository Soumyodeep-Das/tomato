import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";
import type { ProjectFormInput } from "@/lib/validations/project";
import { getDb } from "@/server/db";
import {
  bookmarks,
  categories,
  clientProfiles,
  notifications,
  projectActivityLogs,
  projectAttachments,
  projects,
  projectSkills,
  proposals,
  skills,
} from "@/server/db/schema";
import {
  ForbiddenError,
  InvalidStateTransitionError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

async function assertValidCategoryAndSkills(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  categoryId: string,
  skillIds: string[]
) {
  const [cat] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!cat) {
    throw new ValidationError("Selected category does not exist.", {
      categoryId: ["Select a valid category."],
    });
  }

  const uniqueSkillIds = [...new Set(skillIds)];
  const skillRows = await tx
    .select({ id: skills.id })
    .from(skills)
    .where(inArray(skills.id, uniqueSkillIds));

  if (skillRows.length !== uniqueSkillIds.length) {
    throw new ValidationError("One or more selected skills are invalid.", {
      skillIds: ["Select valid skills from the catalog."],
    });
  }

  return uniqueSkillIds;
}

export async function createProject(
  clientProfileId: string,
  input: ProjectFormInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const uniqueSkillIds = await assertValidCategoryAndSkills(
      tx,
      input.categoryId,
      input.skillIds
    );

    const now = new Date();
    const isPublishing = input.intent === "open";

    const [created] = await tx
      .insert(projects)
      .values({
        clientId: clientProfileId,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        budgetType: input.budgetType,
        budgetMinCents: input.budgetMinCents,
        budgetMaxCents: input.budgetMaxCents,
        deadline: input.deadline,
        expectedDurationDays: input.expectedDurationDays,
        status: isPublishing ? "open" : "draft",
        publishedAt: isPublishing ? now : null,
      })
      .returning({ id: projects.id, status: projects.status });

    await tx.insert(projectSkills).values(
      uniqueSkillIds.map((skillId) => ({
        projectId: created.id,
        skillId,
      }))
    );

    if (input.attachments.length > 0) {
      await tx.insert(projectAttachments).values(
        input.attachments.map((att) => ({
          projectId: created.id,
          uploadedByProfileId: clientProfileId,
          fileName: att.fileName,
          storagePath: att.storagePath,
          mimeType: att.mimeType,
          fileSizeBytes: att.fileSizeBytes,
        }))
      );
    }

    await tx
      .update(clientProfiles)
      .set({
        totalProjectsCount: sql`${clientProfiles.totalProjectsCount} + 1`,
        updatedAt: now,
      })
      .where(eq(clientProfiles.profileId, clientProfileId));

    await tx.insert(projectActivityLogs).values({
      projectId: created.id,
      actorProfileId: clientProfileId,
      eventType: isPublishing ? "project.published" : "project.created",
      entityType: "project",
      entityId: created.id,
      summary: isPublishing
        ? `Published project "${input.title}"`
        : `Created draft project "${input.title}"`,
    });

    return created;
  });
}

export async function updateProject(
  clientProfileId: string,
  projectId: string,
  input: ProjectFormInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .for("update")
      .limit(1);

    if (!existing) {
      throw new NotFoundError("Project not found.");
    }

    if (existing.clientId !== clientProfileId) {
      throw new ForbiddenError("Only the project owner can edit this project.");
    }

    if (existing.status !== "draft" && existing.status !== "open") {
      throw new InvalidStateTransitionError(
        "Projects can only be edited while in draft or open status."
      );
    }

    const uniqueSkillIds = await assertValidCategoryAndSkills(
      tx,
      input.categoryId,
      input.skillIds
    );

    const now = new Date();
    const nextStatus =
      existing.status === "open"
        ? "open"
        : input.intent === "open"
          ? "open"
          : "draft";
    const transitionedToOpen =
      existing.status === "draft" && nextStatus === "open";

    await tx
      .update(projects)
      .set({
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        budgetType: input.budgetType,
        budgetMinCents: input.budgetMinCents,
        budgetMaxCents: input.budgetMaxCents,
        deadline: input.deadline,
        expectedDurationDays: input.expectedDurationDays,
        status: nextStatus,
        publishedAt: transitionedToOpen ? now : existing.publishedAt,
        updatedAt: now,
      })
      .where(eq(projects.id, projectId));

    await tx.delete(projectSkills).where(eq(projectSkills.projectId, projectId));
    await tx.insert(projectSkills).values(
      uniqueSkillIds.map((skillId) => ({
        projectId,
        skillId,
      }))
    );

    if (input.attachments.length > 0) {
      const existingAtts = await tx
        .select({ storagePath: projectAttachments.storagePath })
        .from(projectAttachments)
        .where(eq(projectAttachments.projectId, projectId));
      const existingPaths = new Set(existingAtts.map((a) => a.storagePath));
      const newAtts = input.attachments.filter(
        (a) => !existingPaths.has(a.storagePath)
      );
      if (newAtts.length > 0) {
        await tx.insert(projectAttachments).values(
          newAtts.map((att) => ({
            projectId,
            uploadedByProfileId: clientProfileId,
            fileName: att.fileName,
            storagePath: att.storagePath,
            mimeType: att.mimeType,
            fileSizeBytes: att.fileSizeBytes,
          }))
        );
      }
    }

    await tx.insert(projectActivityLogs).values({
      projectId,
      actorProfileId: clientProfileId,
      eventType: transitionedToOpen ? "project.published" : "project.updated",
      entityType: "project",
      entityId: projectId,
      summary: transitionedToOpen
        ? `Published project "${input.title}"`
        : `Updated project "${input.title}"`,
    });

    return { id: projectId, status: nextStatus };
  });
}

export async function publishDraftProject(
  clientProfileId: string,
  projectId: string
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .for("update")
      .limit(1);

    if (!existing) {
      throw new NotFoundError("Project not found.");
    }
    if (existing.clientId !== clientProfileId) {
      throw new ForbiddenError("Only the project owner can publish this project.");
    }
    if (existing.status !== "draft") {
      throw new InvalidStateTransitionError("Only draft projects can be published.");
    }

    const now = new Date();
    await tx
      .update(projects)
      .set({ status: "open", publishedAt: now, updatedAt: now })
      .where(eq(projects.id, projectId));

    await tx.insert(projectActivityLogs).values({
      projectId,
      actorProfileId: clientProfileId,
      eventType: "project.published",
      entityType: "project",
      entityId: projectId,
      summary: `Published project "${existing.title}"`,
    });
  });
}

export async function closeProject(clientProfileId: string, projectId: string) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .for("update")
      .limit(1);

    if (!existing) {
      throw new NotFoundError("Project not found.");
    }
    if (existing.clientId !== clientProfileId) {
      throw new ForbiddenError("Only the project owner can close this project.");
    }
    if (existing.status !== "draft" && existing.status !== "open") {
      throw new InvalidStateTransitionError(
        "Active or completed projects cannot be closed."
      );
    }

    const now = new Date();
    await tx
      .update(projects)
      .set({
        status: "closed",
        closedAt: now,
        updatedAt: now,
      })
      .where(eq(projects.id, projectId));

    const rejectedProposals = await tx
      .update(proposals)
      .set({
        status: "rejected",
        respondedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(proposals.projectId, projectId),
          eq(proposals.status, "pending")
        )
      )
      .returning({ freelancerId: proposals.freelancerId });

    if (rejectedProposals.length > 0) {
      await tx.insert(notifications).values(
        rejectedProposals.map((p) => ({
          recipientProfileId: p.freelancerId,
          type: "proposal_rejected" as const,
          title: "Project closed by client",
          body: `The project "${existing.title}" was closed before a proposal was selected.`,
          actionUrl: "/freelancer/proposals",
        }))
      );
    }

    await tx.insert(projectActivityLogs).values({
      projectId,
      actorProfileId: clientProfileId,
      eventType: "project.closed",
      entityType: "project",
      entityId: projectId,
      summary: `Closed project "${existing.title}"`,
    });
  });
}

export async function toggleBookmark(
  freelancerProfileId: string,
  projectId: string
): Promise<{ bookmarked: boolean }> {
  const db = getDb();

  const [existing] = await db
    .select({ projectId: bookmarks.projectId })
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.freelancerId, freelancerProfileId),
        eq(bookmarks.projectId, projectId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(bookmarks)
      .where(
        and(
          eq(bookmarks.freelancerId, freelancerProfileId),
          eq(bookmarks.projectId, projectId)
        )
      );
    return { bookmarked: false };
  }

  const [project] = await db
    .select({ id: projects.id, status: projects.status })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project || project.status === "draft") {
    throw new NotFoundError("Project not found.");
  }

  await db
    .insert(bookmarks)
    .values({
      freelancerId: freelancerProfileId,
      projectId,
    })
    .onConflictDoNothing();

  return { bookmarked: true };
}
