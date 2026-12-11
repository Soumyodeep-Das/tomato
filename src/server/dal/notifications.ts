import "server-only";

import { and, count, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import { notifications } from "@/server/db/schema";

export const getUserNotifications = cache(async (profileId: string) => {
  const db = getDb();

  const [items, unreadRow] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        title: notifications.title,
        body: notifications.body,
        actionUrl: notifications.actionUrl,
        isRead: notifications.isRead,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.recipientProfileId, profileId))
      .orderBy(desc(notifications.createdAt))
      .limit(100),
    db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.recipientProfileId, profileId),
          eq(notifications.isRead, false)
        )
      ),
  ]);

  return {
    items,
    unreadCount: unreadRow[0]?.total ?? 0,
  };
});
