"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellOff, Check, CheckCheck, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/server/actions/notifications";

export interface InboxNotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  actionUrl: string;
  isRead: boolean;
  createdAt: Date;
}

export function NotificationsInbox({
  items,
  unreadCount,
}: {
  items: InboxNotificationItem[];
  unreadCount: number;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [isPending, startTransition] = useTransition();

  const visibleItems =
    filter === "unread" ? items.filter((n) => !n.isRead) : items;

  function handleMarkRead(id: string) {
    startTransition(async () => {
      const res = await markNotificationReadAction(id);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success(`Marked ${res.data.markedCount} notification(s) as read.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter notifications"
          className="inline-flex rounded-lg border border-charcoal/15 bg-paper p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              filter === "all"
                ? "bg-warm-white text-near-black shadow-xs"
                : "text-muted hover:text-near-black"
            )}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "unread"}
            onClick={() => setFilter("unread")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              filter === "unread"
                ? "bg-warm-white text-near-black shadow-xs"
                : "text-muted hover:text-near-black"
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unreadCount === 0 || isPending}
          onClick={handleMarkAllRead}
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all as read
        </Button>
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<BellOff className="h-6 w-6" aria-hidden="true" />}
          title={
            filter === "unread"
              ? "You are all caught up"
              : "No notifications yet"
          }
          description={
            filter === "unread"
              ? "No unread notifications remain."
              : "Updates on proposals, deliverables, reviews, and simulated payments will show up here."
          }
        />
      ) : (
        <Card className="divide-y divide-charcoal/10 overflow-hidden border-charcoal/15">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5",
                !item.isRead ? "bg-tomato-tint/25" : "bg-warm-white"
              )}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!item.isRead ? (
                    <Badge variant="tomato">Unread</Badge>
                  ) : null}
                  <h2 className="text-sm font-semibold text-near-black">
                    {item.title}
                  </h2>
                  <span className="font-mono text-[11px] text-muted">
                    {formatDate(item.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-charcoal">{item.body}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {!item.isRead ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleMarkRead(item.id)}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark read
                  </Button>
                ) : null}
                <Link
                  href={item.actionUrl || "/dashboard"}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-charcoal/20 bg-warm-white px-3 text-xs font-medium text-near-black hover:border-tomato hover:text-tomato-ink"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
