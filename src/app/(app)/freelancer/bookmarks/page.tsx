import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectCard } from "@/components/domain/projects/ProjectCard";
import { buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";
import { getFreelancerBookmarks } from "@/server/dal/projects";

export const metadata: Metadata = {
  title: "Saved Projects",
};

async function BookmarksContent() {
  const { profile } = await requireOnboardedPage("freelancer");
  const projects = await getFreelancerBookmarks(profile.id);

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
        title="No saved projects yet"
        description="Browse open marketplace projects and click the bookmark icon to save them here for later."
        action={
          <Link
            href="/freelancer/all-projects"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Browse Projects
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} showBookmark />
      ))}
    </div>
  );
}

export default function FreelancerBookmarksPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            Saved Projects
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Projects you bookmarked while exploring the marketplace.
          </p>
        </div>
        <Link
          href="/freelancer/all-projects"
          className={buttonVariants({ variant: "outline", size: "md" })}
        >
          Browse All Projects
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        }
      >
        <BookmarksContent />
      </Suspense>
    </div>
  );
}
