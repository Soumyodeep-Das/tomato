"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedAction } from "@/server/auth";
import {
  type ActionResult,
  actionFail,
  actionOk,
  mapErrorToActionResult,
} from "@/server/errors";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/services/notification-service";

const notificationIdSchema = z.uuid({
  error: "Invalid notification identifier.",
});

export async function markNotificationReadAction(
  notificationId: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireOnboardedAction();
    const parsed = notificationIdSchema.safeParse(notificationId);
    if (!parsed.success) {
      return actionFail("VALIDATION_ERROR", "Invalid notification identifier.");
    }

    const result = await markNotificationRead(ctx.profile.id, parsed.data);
    revalidatePath("/notifications");
    return actionOk(result);
  } catch (err) {
    return mapErrorToActionResult(err);
  }
}

export async function markAllNotificationsReadAction(): Promise<
  ActionResult<{ markedCount: number }>
> {
  try {
    const ctx = await requireOnboardedAction();
    const result = await markAllNotificationsRead(ctx.profile.id);
    revalidatePath("/notifications");
    return actionOk(result);
  } catch (err) {
    return mapErrorToActionResult(err);
  }
}
