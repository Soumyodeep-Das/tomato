import "server-only";

import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { notifications } from "@/server/db/schema";
import { NotFoundError } from "@/server/errors";

export async function markNotificationRead(
  recipientProfileId: string,
  notificationId: string
) {
  const db = getDb();
  const now = new Date();

  const updated = await db
    .update(notifications)
    .set({
      isRead: true,
      readAt: now,
    })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.recipientProfileId, recipientProfileId)
      )
    )
    .returning({ id: notifications.id });

  if (updated.length === 0) {
    throw new NotFoundError("Notification not found.");
  }

  return { id: updated[0].id };
}

export async function markAllNotificationsRead(recipientProfileId: string) {
  const db = getDb();
  const now = new Date();

  const updated = await db
    .update(notifications)
    .set({
      isRead: true,
      readAt: now,
    })
    .where(
      and(
        eq(notifications.recipientProfileId, recipientProfileId),
        eq(notifications.isRead, false)
      )
    )
    .returning({ id: notifications.id });

  return { markedCount: updated.length };
}
