import "server-only";

import { and, count, desc, eq } from "drizzle-orm";
import { cache } from "react";
import {
  calculateClientProfileCompletion,
  calculateFreelancerProfileCompletion,
} from "@/lib/validations/profile";
import { getFullProfileById } from "@/server/dal/profiles";
import { getDb } from "@/server/db";
import { notifications } from "@/server/db/schema";

export interface ShellNotificationItem {
  id: string;
  title: string;
  body: string;
  actionUrl: string;
  isRead: boolean;
  createdAt: Date;
}

export const getAppShellData = cache(async (profileId: string) => {
  const db = getDb();

  const [fullProfile, unreadResult, recentNotifications] = await Promise.all([
    getFullProfileById(profileId),
    db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.recipientProfileId, profileId),
          eq(notifications.isRead, false)
        )
      ),
    db
      .select({
        id: notifications.id,
        title: notifications.title,
        body: notifications.body,
        actionUrl: notifications.actionUrl,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.recipientProfileId, profileId))
      .orderBy(desc(notifications.createdAt))
      .limit(5),
  ]);

  let completionPercentage = 100;
  if (fullProfile?.role === "freelancer" && fullProfile.freelancer) {
    completionPercentage = calculateFreelancerProfileCompletion({
      fullName: fullProfile.fullName,
      avatarPath: fullProfile.avatarPath,
      headline: fullProfile.freelancer.headline,
      bio: fullProfile.freelancer.bio,
      portfolioUrl: fullProfile.freelancer.portfolioUrl,
      hourlyRateCents: fullProfile.freelancer.hourlyRateCents,
      projectRateCents: fullProfile.freelancer.projectRateCents,
      skillCount: fullProfile.skills.length,
    }).percentage;
  } else if (fullProfile?.role === "client") {
    completionPercentage = calculateClientProfileCompletion({
      fullName: fullProfile.fullName,
      avatarPath: fullProfile.avatarPath,
      companyName: fullProfile.client?.companyName,
      description: fullProfile.client?.description,
      websiteUrl: fullProfile.client?.websiteUrl,
    }).percentage;
  }

  const availabilityStatus =
    fullProfile?.role === "freelancer"
      ? (fullProfile.freelancer?.availabilityStatus ?? null)
      : null;

  return {
    unreadCount: unreadResult[0]?.total ?? 0,
    recentNotifications,
    completionPercentage,
    availabilityStatus,
  };
});
