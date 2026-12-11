import "server-only";

import { and, count, eq, ne, sql } from "drizzle-orm";
import type {
  CreateMilestoneInput,
  UpdateMilestoneInput,
} from "@/lib/validations/milestone";
import { getDb } from "@/server/db";
import {
  deliverables,
  milestones,
  projectActivityLogs,
  projects,
} from "@/server/db/schema";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

export async function createMilestone(
  clientProfileId: string,
  input: CreateMilestoneInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [project] = await tx
      .select({
        id: projects.id,
        clientId: projects.clientId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, input.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }
    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can add milestones."
      );
    }
    if (project.status !== "in_progress") {
      throw new InvalidStateTransitionError(
        "Milestones can only be added to in-progress projects."
      );
    }

    if (input.dependsOnMilestoneId) {
      const [dep] = await tx
        .select({ id: milestones.id, projectId: milestones.projectId })
        .from(milestones)
        .where(eq(milestones.id, input.dependsOnMilestoneId))
        .limit(1);

      if (!dep || dep.projectId !== project.id) {
        throw new ValidationError(
          "Dependency milestone must belong to this project."
        );
      }
    }

    const [maxSeq] = await tx
      .select({
        maxSeq: sql<number>`COALESCE(MAX(${milestones.sequenceNumber}), 0)::int`,
      })
      .from(milestones)
      .where(eq(milestones.projectId, project.id));

    const nextSeq = (maxSeq?.maxSeq ?? 0) + 1;

    const [created] = await tx
      .insert(milestones)
      .values({
        projectId: project.id,
        title: input.title,
        description: input.description,
        agreedAmountCents: input.agreedAmountCents,
        deadline: input.deadline,
        sequenceNumber: nextSeq,
        dependsOnMilestoneId: input.dependsOnMilestoneId,
        status: "pending",
      })
      .returning({ id: milestones.id, sequenceNumber: milestones.sequenceNumber });

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType: "milestone.created",
      entityType: "milestone",
      entityId: created.id,
      summary: `Added milestone M${created.sequenceNumber}: "${input.title}"`,
    });

    return { projectId: project.id, milestoneId: created.id };
  });
}

export async function updateMilestone(
  clientProfileId: string,
  input: UpdateMilestoneInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [milestone] = await tx
      .select()
      .from(milestones)
      .where(eq(milestones.id, input.milestoneId))
      .for("update")
      .limit(1);

    if (!milestone) {
      throw new NotFoundError("Milestone not found.");
    }

    const [project] = await tx
      .select({
        id: projects.id,
        clientId: projects.clientId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, milestone.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }
    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can modify milestones."
      );
    }
    if (project.status !== "in_progress") {
      throw new InvalidStateTransitionError(
        "Milestones can only be edited while the project is in progress."
      );
    }
    if (milestone.status !== "pending") {
      throw new InvalidStateTransitionError(
        "Only pending milestones without submissions can be modified."
      );
    }

    const [delivCount] = await tx
      .select({ cnt: count() })
      .from(deliverables)
      .where(eq(deliverables.milestoneId, milestone.id));

    if ((delivCount?.cnt ?? 0) > 0) {
      throw new InvalidStateTransitionError(
        "Milestones with existing deliverables cannot be edited."
      );
    }

    if (input.dependsOnMilestoneId) {
      if (input.dependsOnMilestoneId === milestone.id) {
        throw new ValidationError("A milestone cannot depend on itself.");
      }

      const [dep] = await tx
        .select({
          id: milestones.id,
          projectId: milestones.projectId,
          sequenceNumber: milestones.sequenceNumber,
        })
        .from(milestones)
        .where(eq(milestones.id, input.dependsOnMilestoneId))
        .limit(1);

      if (
        !dep ||
        dep.projectId !== milestone.projectId ||
        dep.sequenceNumber >= milestone.sequenceNumber
      ) {
        throw new ValidationError(
          "Dependency milestone must be an earlier milestone in the same project."
        );
      }
    }

    await tx
      .update(milestones)
      .set({
        title: input.title,
        description: input.description,
        agreedAmountCents: input.agreedAmountCents,
        deadline: input.deadline,
        dependsOnMilestoneId: input.dependsOnMilestoneId,
        updatedAt: new Date(),
      })
      .where(eq(milestones.id, milestone.id));

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType: "milestone.updated",
      entityType: "milestone",
      entityId: milestone.id,
      summary: `Updated milestone M${milestone.sequenceNumber}: "${input.title}"`,
    });

    return { projectId: project.id };
  });
}

export async function deleteMilestone(
  clientProfileId: string,
  milestoneId: string
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [milestone] = await tx
      .select()
      .from(milestones)
      .where(eq(milestones.id, milestoneId))
      .for("update")
      .limit(1);

    if (!milestone) {
      throw new NotFoundError("Milestone not found.");
    }

    const [project] = await tx
      .select({
        id: projects.id,
        clientId: projects.clientId,
        status: projects.status,
      })
      .from(projects)
      .where(eq(projects.id, milestone.projectId))
      .for("update")
      .limit(1);

    if (!project) {
      throw new NotFoundError("Project not found.");
    }
    if (project.clientId !== clientProfileId) {
      throw new ForbiddenError(
        "Only the project owner can delete milestones."
      );
    }
    if (project.status !== "in_progress") {
      throw new InvalidStateTransitionError(
        "Milestones can only be removed while the project is in progress."
      );
    }
    if (milestone.status !== "pending") {
      throw new InvalidStateTransitionError(
        "Only pending milestones can be deleted."
      );
    }

    const [totalMs] = await tx
      .select({ cnt: count() })
      .from(milestones)
      .where(eq(milestones.projectId, project.id));

    if ((totalMs?.cnt ?? 0) <= 1) {
      throw new InvalidStateTransitionError(
        "A project must retain at least one milestone."
      );
    }

    const [dependents] = await tx
      .select({ cnt: count() })
      .from(milestones)
      .where(
        and(
          eq(milestones.dependsOnMilestoneId, milestone.id),
          ne(milestones.id, milestone.id)
        )
      );

    if ((dependents?.cnt ?? 0) > 0) {
      throw new ConflictError(
        "Another milestone depends on this milestone. Update that dependency first."
      );
    }

    const [delivCount] = await tx
      .select({ cnt: count() })
      .from(deliverables)
      .where(eq(deliverables.milestoneId, milestone.id));

    if ((delivCount?.cnt ?? 0) > 0) {
      throw new InvalidStateTransitionError(
        "Milestones with existing deliverables cannot be deleted."
      );
    }

    await tx.delete(milestones).where(eq(milestones.id, milestone.id));

    await tx.insert(projectActivityLogs).values({
      projectId: project.id,
      actorProfileId: clientProfileId,
      eventType: "milestone.deleted",
      entityType: "milestone",
      entityId: milestone.id,
      summary: `Removed pending milestone M${milestone.sequenceNumber}: "${milestone.title}"`,
    });

    return { projectId: project.id };
  });
}
