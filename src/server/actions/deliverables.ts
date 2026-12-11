"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  reviewDeliverableSchema,
  type SubmitDeliverableInput,
  submitDeliverableSchema,
} from "@/lib/validations/deliverable";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  reviewDeliverable,
  submitDeliverable,
} from "@/server/services/deliverable-service";

export async function submitDeliverableAction(
  payload: unknown
): Promise<ActionResult<{ deliverableId: string; versionNumber: number }>> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    const parsed = submitDeliverableSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        flattened.formErrors[0] ?? "Please review your deliverable fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const res = await submitDeliverable(
      profile.id,
      profile.fullName,
      parsed.data as SubmitDeliverableInput
    );

    revalidatePath(`/projects/${res.projectId}/workspace`);
    revalidatePath(`/projects/${res.projectId}/milestones/${res.milestoneId}`);
    revalidatePath("/freelancer/dashboard");
    revalidatePath("/client/dashboard");

    return actionOk({
      deliverableId: res.deliverableId,
      versionNumber: res.versionNumber,
    });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to submit deliverable.");
  }
}

export async function reviewDeliverableAction(
  payload: unknown
): Promise<ActionResult<{ decision: "approved" | "rejected" }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    const parsed = reviewDeliverableSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        flattened.fieldErrors.feedback?.[0] ??
          "Please review your decision details.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const res = await reviewDeliverable(profile.id, parsed.data);

    revalidatePath(`/projects/${res.projectId}/workspace`);
    revalidatePath(`/projects/${res.projectId}/milestones/${res.milestoneId}`);
    revalidatePath(`/projects/${res.projectId}/history`);
    revalidatePath("/client/dashboard");
    revalidatePath("/client/payments");
    revalidatePath("/freelancer/dashboard");
    revalidatePath("/freelancer/payments");

    return actionOk({ decision: res.decision });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to record deliverable review.");
  }
}
