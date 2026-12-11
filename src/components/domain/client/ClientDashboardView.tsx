import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  FileCheck2,
  FolderKanban,
  Inbox,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
// import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { formatBudgetRange, formatCents, formatDate } from "@/lib/format";
import {
  type ClientDashboardData,
  computeMilestoneProgressPercent,
} from "@/server/dal/client-dashboard";

const PROJECT_STATUS_BADGE = {
  draft: { label: "Draft", variant: "neutral" as const },
  open: { label: "Open", variant: "tomato" as const },
  in_progress: { label: "In Progress", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  closed: { label: "Closed", variant: "neutral" as const },
};

const MILESTONE_STATUS_BADGE = {
  pending: { label: "Pending", variant: "neutral" as const },
  submitted: { label: "Submitted", variant: "warning" as const },
  approved: { label: "Approved", variant: "success" as const },
  rejected: { label: "Revision Requested", variant: "danger" as const },
};

export function ClientDashboardView({
  clientName,
  data,
}: {
  clientName: string;
  data: ClientDashboardData;
}) {
  const { kpis } = data;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          {/* <Badge variant="tomato" className="mb-2 font-mono uppercase">
            Client Command Center
          </Badge> */}
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            Welcome back, <span className="text-tomato">{clientName}</span>
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Review incoming proposals, inspect submitted deliverables, and track
            milestone progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/client/projects"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            My Projects
          </Link>
          <Link
            href="/client/projects/new"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            <span className="text-paper">Post a Project</span>
          </Link>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Active Projects</span>
              <FolderKanban className="h-4 w-4 text-tomato-ink" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.inProgressProjectsCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              {kpis.openProjectsCount} open · {kpis.completedProjectsCount}{" "}
              completed
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Pending Proposals</span>
              <Inbox className="h-4 w-4 text-tomato-ink" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.pendingProposalsCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Awaiting selection on open projects
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Deliverables to Review</span>
              <CheckSquare className="h-4 w-4 text-warning" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.pendingDeliverablesCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Pending your approval or feedback
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15 bg-near-black text-warm-white">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>
                Released Total
              </span>
              <Wallet className="h-4 w-4 text-warning" aria-hidden="true" />
              {/* <SimulatedBadge label="Simulated" /> */}
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {formatCents(kpis.totalReleasedSimulatedCents)}
            </p>
            <p className="mt-1 text-xs text-muted">
              Amount disbursed to freelancers
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Action Queues: Deliverables & Proposals */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-charcoal/15">
          <CardHeader>
            <CardTitle>Deliverables Awaiting Review</CardTitle>
            <CardDescription>
              Approve completed milestones or request revisions with feedback.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.pendingDeliverables.length === 0 ? (
              <EmptyState
                icon={<FileCheck2 className="h-5 w-5" aria-hidden="true" />}
                title="No deliverables waiting"
                description="When an assigned freelancer submits work for a milestone, it will appear right here for your review."
              />
            ) : (
              <ul className="space-y-3">
                {data.pendingDeliverables.map((item) => (
                  <li
                    key={item.deliverableId}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="warning" className="font-mono">
                          v{item.versionNumber}
                        </Badge>
                        <span className="text-sm font-semibold text-near-black">
                          {item.milestoneTitle}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-charcoal">
                        {item.projectTitle} · by {item.freelancerName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        Submitted {formatDate(item.submittedAt)} ·{" "}
                        {formatCents(item.agreedAmountCents)}
                      </p>
                    </div>
                    <Link
                      href={`/projects/${item.projectId}/milestones/${item.milestoneId}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                      })}
                    >
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-charcoal/15">
          <CardHeader>
            <CardTitle>Recent Incoming Proposals</CardTitle>
            <CardDescription>
              Evaluate pricing, estimated duration, and milestone breakdowns.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.pendingProposals.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
                title="No pending proposals"
                description="Proposals from freelancers on your open projects will appear here once submitted."
              />
            ) : (
              <ul className="space-y-3">
                {data.pendingProposals.map((item) => (
                  <li
                    key={item.proposalId}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-near-black">
                        {item.freelancerName}
                      </p>
                      <p className="mt-0.5 text-xs text-charcoal">
                        {item.projectTitle}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted">
                        {formatCents(item.proposedPriceCents)} ·{" "}
                        {item.estimatedDurationDays} days ·{" "}
                        {formatDate(item.submittedAt)}
                      </p>
                    </div>
                    <Link
                      href={`/client/projects/${item.projectId}/proposals`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Evaluate
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Projects Progress & Upcoming Deadlines */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-charcoal/15 lg:col-span-7">
          <CardHeader>
            <CardTitle>Active & Open Projects</CardTitle>
            <CardDescription>
              Track milestone completion ratios and proposal volume.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.activeProjects.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
                title="No active or open projects yet"
                description="Your published and in-progress projects will appear here with real-time milestone progress once project creation launches in Stage 10."
              />
            ) : (
              <div className="space-y-4">
                {data.activeProjects.map((project) => {
                  const statusMeta = PROJECT_STATUS_BADGE[project.status];
                  const pct = computeMilestoneProgressPercent(
                    project.approvedMilestones,
                    project.totalMilestones
                  );
                  return (
                    <div
                      key={project.id}
                      className="rounded-xl border border-charcoal/12 bg-paper p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant={statusMeta.variant}>
                              {statusMeta.label}
                            </Badge>
                            <span className="font-mono text-xs text-muted">
                              Due {formatDate(project.deadline)}
                            </span>
                          </div>
                          <h3 className="mt-2 text-base font-semibold text-near-black">
                            {project.title}
                          </h3>
                        </div>
                        <span className="font-mono text-xs font-semibold text-near-black">
                          {formatBudgetRange(
                            project.budgetMinCents,
                            project.budgetMaxCents,
                            project.budgetType
                          )}
                        </span>
                      </div>

                      {project.status === "in_progress" ? (
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-charcoal">
                              {project.approvedMilestones} of{" "}
                              {project.totalMilestones} milestones approved
                            </span>
                            <span className="font-mono font-semibold text-near-black">
                              {pct}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone">
                            <div
                              className="h-full bg-tomato"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 font-mono text-xs text-muted">
                          {project.pendingProposals} pending proposal
                          {project.pendingProposals === 1 ? "" : "s"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-charcoal/15 lg:col-span-5">
          <CardHeader>
            <CardTitle>Upcoming Milestone Deadlines</CardTitle>
            <CardDescription>
              Next due milestones across in-progress contracts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.upcomingDeadlines.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
                title="No upcoming deadlines"
                description="Deadlines for active project milestones will appear here once a proposal is accepted."
              />
            ) : (
              <ul className="space-y-3">
                {data.upcomingDeadlines.map((item) => {
                  const statusMeta = MILESTONE_STATUS_BADGE[item.status];
                  return (
                    <li
                      key={item.milestoneId}
                      className="rounded-lg border border-charcoal/12 bg-paper p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                        <span className="font-mono text-xs font-medium text-near-black">
                          {formatDate(item.deadline)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-near-black">
                        {item.milestoneTitle}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-muted">
                        <span className="truncate">{item.projectTitle}</span>
                        <span className="font-mono">
                          {formatCents(item.agreedAmountCents)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
