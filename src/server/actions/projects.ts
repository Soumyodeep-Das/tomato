"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type ProjectFormInput,
  projectInputSchema,
} from "@/lib/validations/project";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  closeProject,
  createProject,
  publishDraftProject,
  updateProject,
} from "@/server/services/project-service";

export async function createProjectAction(
  payload: unknown
): Promise<ActionResult<{ projectId: string }>> {
  let createdId: string | null = null;

  try {
    const { profile } = await requireOnboardedAction("client");
    const parsed = projectInputSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please fix the highlighted project fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const created = await createProject(
      profile.id,
      parsed.data as ProjectFormInput
    );
    createdId = created.id;

    revalidatePath("/client/projects");
    revalidatePath("/client/dashboard");
    revalidatePath("/freelancer/all-projects");
    revalidatePath("/client/all-projects");
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to create project.");
  }

  redirect(`/projects/${createdId}`);
}

export async function updateProjectAction(
  projectId: string,
  payload: unknown
): Promise<ActionResult<{ projectId: string }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    if (!z.uuid().safeParse(projectId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid project identifier.");
    }

    const parsed = projectInputSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please fix the highlighted project fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    await updateProject(profile.id, projectId, parsed.data as ProjectFormInput);

    revalidatePath("/client/projects");
    revalidatePath(`/client/projects/${projectId}/edit`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/freelancer/all-projects");
    revalidatePath("/client/all-projects");

    return actionOk({ projectId });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to update project.");
  }
}

export async function publishProjectAction(
  projectId: string
): Promise<ActionResult<{ published: true }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    if (!z.uuid().safeParse(projectId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid project identifier.");
    }

    await publishDraftProject(profile.id, projectId);

    revalidatePath("/client/projects");
    revalidatePath("/client/dashboard");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/freelancer/all-projects");
    revalidatePath("/client/all-projects");

    return actionOk({ published: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to publish project.");
  }
}

export async function closeProjectAction(
  projectId: string
): Promise<ActionResult<{ closed: true }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    if (!z.uuid().safeParse(projectId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid project identifier.");
    }

    await closeProject(profile.id, projectId);

    revalidatePath("/client/projects");
    revalidatePath("/client/dashboard");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/freelancer/all-projects");
    revalidatePath("/client/all-projects");

    return actionOk({ closed: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to close project.");
  }
}
