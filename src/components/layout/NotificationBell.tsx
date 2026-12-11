"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";
import { markAllNotificationsReadAction } from "@/server/actions/notifications";
import type { ShellNotificationItem } from "@/server/dal/shell";

export function NotificationBell({
  unreadCount,
  recentNotifications,
}: {
  unreadCount: number;
  recentNotifications: ShellNotificationItem[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-charcoal/15 bg-warm-white text-near-black transition-colors hover:bg-paper cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-tomato px-1 font-mono text-[10px] font-bold text-near-black">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={panelId}
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-charcoal/20 bg-warm-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-charcoal/10 px-4 py-3">
            <span className="text-sm font-semibold text-near-black">
              Notifications ({unreadCount})
            </span>
            {unreadCount > 0 ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await markAllNotificationsReadAction();
                    if (!res.success) {
                      toast.error(res.error.message);
                      return;
                    }
                    router.refresh();
                  });
                }}
                className="text-xs font-medium text-tomato-ink hover:underline cursor-pointer disabled:opacity-50"
              >
                Mark all read
              </button>
            ) : (
              <span className="font-mono text-xs text-muted">All read</span>
            )}
          </div>

          {recentNotifications.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs leading-relaxed text-muted">
              No notifications yet. Activity from proposals, milestone
              submissions, and simulated payouts will appear here.
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-charcoal/10 overflow-y-auto">
              {recentNotifications.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.actionUrl || "/dashboard"}
                    onClick={() => setOpen(false)}
                    className="block px-4 py-3 transition-colors hover:bg-paper"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-near-black">
                        {item.title}
                      </p>
                      {!item.isRead ? (
                        <span
                          className="mt-1 h-2 w-2 shrink-0 rounded-full bg-tomato"
                          aria-label="Unread"
                        />
                      ) : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-charcoal">
                      {item.body}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-muted">
                      {formatDate(item.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-charcoal/10 px-4 py-2.5 text-center">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-tomato-ink hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
