import type { Metadata } from "next";
import { Suspense } from "react";
import { FreelancerDashboardView } from "@/components/domain/freelancer/FreelancerDashboardView";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";
import { getFreelancerDashboardData } from "@/server/dal/freelancer-dashboard";

export const metadata: Metadata = {
  title: "Freelancer Dashboard",
};

async function FreelancerDashboardLoader() {
  const { profile } = await requireOnboardedPage("freelancer");
  const data = await getFreelancerDashboardData(profile.id);

  return (
    <FreelancerDashboardView
      freelancerId={profile.id}
      freelancerName={profile.fullName}
      data={data}
    />
  );
}

export default function FreelancerDashboardPage() {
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
      <FreelancerDashboardLoader />
    </Suspense>
  );
}
