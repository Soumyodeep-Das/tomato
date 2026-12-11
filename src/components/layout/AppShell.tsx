"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { AvailabilityTogglePill } from "@/components/domain/freelancer/AvailabilityTogglePill";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { RoleSidebar } from "@/components/layout/RoleSidebar";
import type { RoleNavItem } from "@/lib/navigation";
import { getAvatarPublicUrl } from "@/lib/storage";
import type { AuthenticatedProfile } from "@/server/auth";
import type { ShellNotificationItem } from "@/server/dal/shell";

export function AppShell({
  profile,
  navItems,
  unreadCount,
  recentNotifications,
  completionPercentage,
  availabilityStatus,
  children,
}: {
  profile: AuthenticatedProfile;
  navItems: RoleNavItem[];
  unreadCount: number;
  recentNotifications: ShellNotificationItem[];
  completionPercentage: number;
  availabilityStatus?: "available" | "busy" | "unavailable" | null;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const avatarUrl = getAvatarPublicUrl(profile.avatarPath);
  const initials = profile.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="flex min-h-screen bg-paper text-near-black">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <RoleSidebar
        role={profile.role}
        navItems={navItems}
        completionPercentage={completionPercentage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-charcoal/12 bg-warm-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-charcoal/15 text-near-black hover:bg-paper lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* <div className="hidden sm:block">
              <SimulatedBadge label="Academic Demo · Simulated Ledger" />
            </div> */}
          </div>

          <div className="flex items-center gap-3">
            {profile.role === "freelancer" && availabilityStatus ? (
              <AvailabilityTogglePill initialStatus={availabilityStatus} />
            ) : null}
            <NotificationBell
              unreadCount={unreadCount}
              recentNotifications={recentNotifications}
            />

            <Link
              href="/settings/profile"
              className="flex items-center gap-2.5 rounded-lg border border-charcoal/15 bg-warm-white px-2.5 py-1.5 transition-colors hover:bg-paper"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-near-black text-xs font-semibold text-warm-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={`${profile.fullName} avatar`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials || "T"}</span>
                )}
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-36 truncate text-xs font-semibold text-near-black">
                  {profile.fullName}
                </p>
                <p className="font-mono text-[10px] text-tomato uppercase">
                  {profile.role}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
