"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createMilestoneSchema,
  updateMilestoneSchema,
} from "@/lib/validations/milestone";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  createMilestone,
  deleteMilestone,
  updateMilestone,
} from "@/server/services/milestone-service";

export async function createMilestoneAction(
  payload: unknown
): Promise<ActionResult<{ milestoneId: string }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    const parsed = createMilestoneSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please fix the highlighted milestone fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const res = await createMilestone(profile.id, parsed.data);
    revalidatePath(`/projects/${res.projectId}/workspace`);
    revalidatePath("/client/dashboard");
    revalidatePath("/freelancer/dashboard");

    return actionOk({ milestoneId: res.milestoneId });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to create milestone.");
  }
}

export async function updateMilestoneAction(
  payload: unknown
): Promise<ActionResult<{ updated: true }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    const parsed = updateMilestoneSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please fix the highlighted milestone fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const res = await updateMilestone(profile.id, parsed.data);
    revalidatePath(`/projects/${res.projectId}/workspace`);
    revalidatePath("/client/dashboard");
    revalidatePath("/freelancer/dashboard");

    return actionOk({ updated: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to update milestone.");
  }
}

export async function deleteMilestoneAction(
  milestoneId: string
): Promise<ActionResult<{ deleted: true }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    if (!z.uuid().safeParse(milestoneId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid milestone identifier.");
    }

    const res = await deleteMilestone(profile.id, milestoneId);
    revalidatePath(`/projects/${res.projectId}/workspace`);
    revalidatePath("/client/dashboard");
    revalidatePath("/freelancer/dashboard");

    return actionOk({ deleted: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to delete milestone.");
  }
}
