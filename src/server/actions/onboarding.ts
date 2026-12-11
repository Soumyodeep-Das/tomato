"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type OnboardingSubmissionInput,
  onboardingSubmissionSchema,
} from "@/lib/validations/profile";
import { requireActionAuth } from "@/server/auth";
import {
  actionFail,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";
import { completeOnboarding } from "@/server/services/profile-service";

export async function completeOnboardingAction(
  payload: OnboardingSubmissionInput
): Promise<ActionResult<{ redirectTo: string }>> {
  let destination: string | null = null;

  try {
    const { authUser } = await requireActionAuth();
    const parsed = onboardingSubmissionSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      return actionFail(
        "VALIDATION_ERROR",
        "Please fix the highlighted fields.",
        flattened.fieldErrors as Record<string, string[]>
      );
    }

    const result = await completeOnboarding({
      supabaseUserId: authUser.id,
      email: authUser.email ?? "",
      input: parsed.data,
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");

    destination =
      result.role === "client"
        ? "/client/dashboard"
        : "/freelancer/dashboard";
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to complete onboarding.");
  }

  // Note: Stage 7 builds /client/dashboard and /freelancer/dashboard;
  // /dashboard routes cleanly in the meantime.
  void destination;
  redirect("/dashboard");
}
