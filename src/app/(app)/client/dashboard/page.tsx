import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientDashboardView } from "@/components/domain/client/ClientDashboardView";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";
import { getClientDashboardData } from "@/server/dal/client-dashboard";

export const metadata: Metadata = {
  title: "Client Dashboard",
};

async function ClientDashboardLoader() {
  const { profile } = await requireOnboardedPage("client");
  const data = await getClientDashboardData(profile.id);

  return <ClientDashboardView clientName={profile.fullName} data={data} />;
}

export default function ClientDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      }
    >
      <ClientDashboardLoader />
    </Suspense>
  );
}
