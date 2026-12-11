import { FolderPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClientProjectActions } from "@/components/domain/projects/ClientProjectActions";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { formatBudgetRange, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { computeMilestoneProgressPercent } from "@/server/dal/client-dashboard";
import { getClientProjects } from "@/server/dal/projects";

export const metadata: Metadata = {
  title: "My Projects",
};

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "draft", label: "Drafts" },
  { key: "closed", label: "Closed" },
] as const;

const STATUS_BADGE = {
  draft: { label: "Draft", variant: "neutral" as const },
  open: { label: "Open", variant: "tomato" as const },
  in_progress: { label: "In Progress", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  closed: { label: "Closed", variant: "neutral" as const },
};

async function ClientProjectsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { profile } = await requireOnboardedPage("client");
  const params = await searchParams;
  const rawStatus = typeof params.status === "string" ? params.status : "all";
  const statusFilter = STATUS_TABS.some((t) => t.key === rawStatus)
    ? (rawStatus as (typeof STATUS_TABS)[number]["key"])
    : "all";

  const rows = await getClientProjects(profile.id, statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <Link
              key={tab.key}
              href={
                tab.key === "all"
                  ? "/client/projects"
                  : `/client/projects?status=${tab.key}`
              }
              className={cn(
                "rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors",
                active
                  ? "border-near-black bg-near-black text-warm-white"
                  : "border-charcoal/20 bg-warm-white text-charcoal hover:bg-paper"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FolderPlus className="h-5 w-5" aria-hidden="true" />}
          title="No projects in this view"
          description="Publish a scoped project to receive structured milestone proposals from freelancers."
          action={
            <Link
              href="/client/projects/new"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              <span className="text-paper">Post a Project</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {rows.map((project) => {
            const meta = STATUS_BADGE[project.status];
            const progress = computeMilestoneProgressPercent(
              project.approvedMilestones,
              project.totalMilestones
            );
            return (
              <Card key={project.id} className="border-charcoal/15">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <Badge variant="neutral">{project.categoryName}</Badge>
                        <span className="font-mono text-xs text-muted">
                          Due {formatDate(project.deadline)}
                        </span>
                      </div>

                      <Link
                        href={`/projects/${project.id}`}
                        className="block text-lg font-semibold text-near-black hover:text-tomato-ink"
                      >
                        {project.title}
                      </Link>

                      <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-charcoal">
                        <span>
                          {formatBudgetRange(
                            project.budgetMinCents,
                            project.budgetMaxCents,
                            project.budgetType
                          )}
                        </span>
                        <span>{project.expectedDurationDays}d est.</span>
                        {project.status === "open" ? (
                          <span>
                            {project.pendingProposalsCount} pending proposal
                            {project.pendingProposalsCount === 1 ? "" : "s"}
                          </span>
                        ) : null}
                        {project.status === "in_progress" ||
                        project.status === "completed" ? (
                          <span>
                            Milestones: {project.approvedMilestones}/
                            {project.totalMilestones} ({progress}%)
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {project.status === "draft" || project.status === "open" ? (
                        <Link
                          href={`/client/projects/${project.id}/edit`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Edit
                        </Link>
                      ) : null}
                      {project.status === "open" ? (
                        <Link
                          href={`/client/projects/${project.id}/proposals`}
                          className={buttonVariants({
                            variant: "primary",
                            size: "sm",
                          })}
                        >
                          Proposals ({project.pendingProposalsCount})
                        </Link>
                      ) : null}
                      {project.status === "in_progress" ||
                      project.status === "completed" ? (
                        <Link
                          href={`/projects/${project.id}/workspace`}
                          className={buttonVariants({
                            variant: "primary",
                            size: "sm",
                          })}
                        >
                          <span className="text-paper">Workspace</span>
                        </Link>
                      ) : null}
                      <ClientProjectActions
                        projectId={project.id}
                        status={project.status}
                        projectTitle={project.title}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ClientProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Manage drafts, published listings, active contracts, and completed
            projects.
          </p>
        </div>

        <Link
          href="/client/projects/new"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <span className="text-paper">Post a Project</span>
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        }
      >
        <ClientProjectsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
