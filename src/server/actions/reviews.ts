"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { submitProjectReviewSchema } from "@/lib/validations/review";
import { requireOnboardedAction } from "@/server/auth";
import {
  type ActionResult,
  actionFail,
  actionOk,
  mapErrorToActionResult,
} from "@/server/errors";
import { submitProjectReview } from "@/server/services/review-service";

export async function submitProjectReviewAction(
  payload: unknown
): Promise<ActionResult<{ reviewId: string }>> {
  try {
    const ctx = await requireOnboardedAction("client");
    const parsed = submitProjectReviewSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        flat.formErrors[0] ?? "Please review the highlighted review fields.",
        flat.fieldErrors as Record<string, string[]>
      );
    }

    const result = await submitProjectReview(
      ctx.profile.id,
      ctx.profile.fullName,
      parsed.data
    );

    revalidatePath(`/projects/${result.projectId}/workspace`);
    revalidatePath(`/projects/${result.projectId}/history`);
    revalidatePath(`/freelancers/${result.freelancerId}`);

    return actionOk({ reviewId: result.reviewId });
  } catch (err) {
    return mapErrorToActionResult(err);
  }
}
