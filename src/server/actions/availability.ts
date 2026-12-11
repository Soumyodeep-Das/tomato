"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { availabilityUpdateSchema } from "@/lib/validations/profile";
import { requireOnboardedAction } from "@/server/auth";
import { getDb } from "@/server/db";
import { freelancerProfiles } from "@/server/db/schema";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";

export async function updateAvailabilityAction(
  availabilityStatus: "available" | "busy" | "unavailable"
): Promise<ActionResult<{ availabilityStatus: "available" | "busy" | "unavailable" }>> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    const parsed = availabilityUpdateSchema.safeParse({ availabilityStatus });

    if (!parsed.success) {
      return actionFail("VALIDATION_ERROR", "Invalid availability status.");
    }

    const db = getDb();
    await db
      .update(freelancerProfiles)
      .set({
        availabilityStatus: parsed.data.availabilityStatus,
        updatedAt: new Date(),
      })
      .where(eq(freelancerProfiles.profileId, profile.id));

    revalidatePath("/freelancer/dashboard");
    revalidatePath("/settings/profile");
    revalidatePath(`/freelancers/${profile.id}`);

    return actionOk({ availabilityStatus: parsed.data.availabilityStatus });
  } catch (err) {
    return mapErrorToActionResult(err, "Unable to update availability status.");
  }
}
