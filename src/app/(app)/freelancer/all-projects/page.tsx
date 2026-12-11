import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectDiscoveryView } from "@/components/domain/projects/ProjectDiscoveryView";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";

export const metadata: Metadata = {
  title: "Browse Projects",
};

async function FreelancerAllProjectsLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { profile } = await requireOnboardedPage("freelancer");

  return (
    <ProjectDiscoveryView
      basePath="/freelancer/all-projects"
      freelancerProfileId={profile.id}
      searchParams={searchParams}
    />
  );
}

export default function FreelancerAllProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-8">
      <div>
        <span className="font-mono text-xs font-semibold tracking-wider text-tomato-ink uppercase">
          Marketplace Discovery
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-near-black sm:text-4xl">
          Browse Scoped Projects
        </h1>
        <p className="mt-2 max-w-2xl text-base text-charcoal">
          Filter opportunities by category, required skills, budget range, and
          target deadline.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-44 w-full rounded-xl" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-64 rounded-xl" />
            </div>
          </div>
        }
      >
        <FreelancerAllProjectsLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
