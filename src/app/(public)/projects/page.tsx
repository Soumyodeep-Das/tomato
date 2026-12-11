import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";

async function RoleProjectDirectoryRedirect() {
  const { profile } = await requireOnboardedPage();
  return redirect(
    profile.role === "client"
      ? "/client/all-projects"
      : "/freelancer/all-projects"
  );
}

export default function ProjectsRoleRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      }
    >
      <RoleProjectDirectoryRedirect />
    </Suspense>
  );
}
