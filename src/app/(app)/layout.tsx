import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { getRoleNavItems } from "@/lib/navigation";
import { requireOnboardedPage } from "@/server/auth";
import { getAppShellData } from "@/server/dal/shell";

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  await connection();
  const { profile } = await requireOnboardedPage();
  const shellData = await getAppShellData(profile.id);
  const navItems = getRoleNavItems(profile.role, profile.id);

  return (
    <AppShell
      profile={profile}
      navItems={navItems}
      unreadCount={shellData.unreadCount}
      recentNotifications={shellData.recentNotifications}
      completionPercentage={shellData.completionPercentage}
      availabilityStatus={shellData.availabilityStatus}
    >
      {children}
    </AppShell>
  );
}

function AppShellFallback() {
  return (
    <div className="flex min-h-screen bg-paper">
      <div className="hidden w-64 shrink-0 border-r border-charcoal/12 bg-warm-white p-5 lg:block">
        <Skeleton className="h-8 w-32" />
        <div className="mt-8 space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
      <div className="flex-1">
        <div className="h-16 border-b border-charcoal/12 bg-warm-white px-6" />
        <div className="mx-auto max-w-6xl space-y-6 p-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
