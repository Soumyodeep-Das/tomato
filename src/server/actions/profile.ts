"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { resetPasswordSchema } from "@/lib/validations/auth";
import {
  type ClientProfileInput,
  clientProfileFieldsSchema,
  type FreelancerProfileInput,
  freelancerProfileFieldsSchema,
} from "@/lib/validations/profile";
import { requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  updateClientProfile,
  updateFreelancerProfile,
} from "@/server/services/profile-service";

export async function updateFreelancerProfileAction(
  payload: FreelancerProfileInput
): Promise<ActionResult<{ updated: true }>> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    const parsed = freelancerProfileFieldsSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please review the highlighted fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    await updateFreelancerProfile(profile.id, parsed.data);

    revalidatePath("/settings/profile");
    revalidatePath(`/freelancers/${profile.id}`);
    revalidatePath("/dashboard");

    return actionOk({ updated: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Failed to update freelancer profile.");
  }
}

export async function updateClientProfileAction(
  payload: ClientProfileInput
): Promise<ActionResult<{ updated: true }>> {
  try {
    const { profile } = await requireOnboardedAction("client");
    const parsed = clientProfileFieldsSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please review the highlighted fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    await updateClientProfile(profile.id, parsed.data);

    revalidatePath("/settings/profile");
    revalidatePath("/dashboard");

    return actionOk({ updated: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Failed to update client profile.");
  }
}

export async function changePasswordAction(payload: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult<{ updated: true }>> {
  try {
    await requireOnboardedAction();
    const parsed = resetPasswordSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please review your password inputs.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return actionFail(
        "VALIDATION_ERROR",
        error.message || "Unable to update password."
      );
    }

    return actionOk({ updated: true });
  } catch (err) {
    return mapErrorToActionResult(err, "Failed to change password.");
  }
}
