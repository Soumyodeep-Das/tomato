"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type SubmitProposalInput,
  submitProposalSchema,
} from "@/lib/validations/proposal";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  submitProposal,
  withdrawProposal,
} from "@/server/services/proposal-service";

export async function submitProposalAction(
  payload: unknown
): Promise<ActionResult<{ proposalId: string }>> {
  let projectIdForReval = "";

  try {
    const { profile } = await requireOnboardedAction("freelancer");
    const parsed = submitProposalSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        flattened.formErrors[0] ?? "Please review your proposal details.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    projectIdForReval = parsed.data.projectId;
    await submitProposal(
      profile.id,
      profile.fullName,
      parsed.data as SubmitProposalInput
    );

    revalidatePath(`/projects/${projectIdForReval}`);
    revalidatePath("/freelancer/proposals");
    revalidatePath("/freelancer/dashboard");
    revalidatePath("/client/dashboard");
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to submit proposal.");
  }

  redirect("/freelancer/proposals");
}

export async function withdrawProposalAction(
  proposalId: string
): Promise<ActionResult<{ withdrawn: true }>> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    if (!z.uuid().safeParse(proposalId).success) {
      return actionFail("VALIDATION_ERROR", "Invalid proposal identifier.");
    }

    const res = await withdrawProposal(profile.id, proposalId);

    revalidatePath("/freelancer/proposals");
    revalidatePath("/freelancer/dashboard");
    revalidatePath(`/projects/${res.projectId}`);

    return actionOk({ withdrawn: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to withdraw proposal.");
  }
}
