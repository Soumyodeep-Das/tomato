import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { NotificationsInbox } from "@/components/domain/notifications/NotificationsInbox";
import { requireOnboardedPage } from "@/server/auth";
import { getUserNotifications } from "@/server/dal/notifications";

export const metadata: Metadata = {
  title: "Notifications",
};

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <NotificationsBody />
    </Suspense>
  );
}

async function NotificationsBody() {
  const ctx = await requireOnboardedPage();
  const data = await getUserNotifications(ctx.profile.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-near-black">
          Notifications Inbox
        </h1>
        <p className="mt-1 text-sm text-muted">
          Track proposals, milestone deliverables, approvals, and simulated
          payout alerts.
        </p>
      </div>

      <NotificationsInbox
        items={data.items}
        unreadCount={data.unreadCount}
      />
    </div>
  );
}
