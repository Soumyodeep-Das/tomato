import { Briefcase } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getFreelancerAssignedProjects } from "@/server/dal/proposals";

export const metadata: Metadata = {
  title: "Active Projects",
};

const STATUS_BADGE = {
  draft: { label: "Draft", variant: "neutral" as const },
  open: { label: "Open", variant: "tomato" as const },
  in_progress: { label: "In Progress", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  closed: { label: "Closed", variant: "neutral" as const },
};

async function FreelancerProjectsContent() {
  const { profile } = await requireOnboardedPage("freelancer");
  const projects = await getFreelancerAssignedProjects(profile.id);

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
        title="No assigned projects yet"
        description="Once a client accepts one of your proposals, your milestone contract will appear here."
        action={
          <Link
            href="/freelancer/all-projects"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Browse Open Projects
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {projects.map((project) => {
        const meta = STATUS_BADGE[project.status];
        return (
          <Card key={project.id} className="border-charcoal/15">
            <CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                  <Badge variant="neutral">{project.categoryName}</Badge>
                  <span className="font-mono text-xs text-muted">
                    Deadline {formatDate(project.deadline)}
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-near-black">
                  {project.title}
                </h2>

                <p className="text-xs text-muted">
                  Client: {project.clientName}
                  {project.companyName ? ` · ${project.companyName}` : ""}
                </p>

                <div className="max-w-md pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-charcoal">
                      {project.approvedMilestones} of {project.totalMilestones}{" "}
                      milestones approved
                    </span>
                    <span className="font-mono font-semibold text-near-black">
                      {project.progressPercent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone">
                    <div
                      className="h-full bg-tomato"
                      style={{ width: `${project.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/projects/${project.id}/workspace`}
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  <span className="text-paper">Open Workspace</span>
                </Link>
                <Link
                  href={`/projects/${project.id}/history`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  History
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function FreelancerProjectsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Active & Completed Projects
        </h1>
        <p className="mt-1 text-sm text-charcoal">
          Manage assigned milestone contracts and submit deliverables.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
        }
      >
        <FreelancerProjectsContent />
      </Suspense>
    </div>
  );
}
