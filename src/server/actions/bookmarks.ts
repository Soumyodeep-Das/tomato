"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import { toggleBookmark } from "@/server/services/project-service";

export async function toggleBookmarkAction(
  projectId: string
): Promise<ActionResult<{ bookmarked: boolean }>> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    if (!z.uuid().safeParse(projectId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid project identifier.");
    }

    const result = await toggleBookmark(profile.id, projectId);

    revalidatePath("/freelancer/all-projects");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/freelancer/bookmarks");
    revalidatePath("/freelancer/dashboard");

    return actionOk(result);
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to update bookmark.");
  }
}
