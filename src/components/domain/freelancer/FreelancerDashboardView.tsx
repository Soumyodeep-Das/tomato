import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  Lock,
  Send,
} from "lucide-react";
import Link from "next/link";
import { AvailabilityTogglePill } from "@/components/domain/freelancer/AvailabilityTogglePill";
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
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { formatBudgetRange, formatCents, formatDate } from "@/lib/format";
import type { FreelancerDashboardData } from "@/server/dal/freelancer-dashboard";

export function FreelancerDashboardView({
  freelancerId,
  freelancerName,
  data,
}: {
  freelancerId: string;
  freelancerName: string;
  data: FreelancerDashboardData;
}) {
  const { kpis } = data;

  return (
    <div className="space-y-8">
      {/* Header + Availability */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="tomato" className="mb-2 font-mono uppercase">
            Freelancer Workspace
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            Welcome back, {freelancerName}
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Track active milestone contracts, address review feedback, and manage
            availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AvailabilityTogglePill initialStatus={data.availabilityStatus} />
          <Link
            href="/projects"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Browse Projects
          </Link>
          <Link
            href={`/freelancers/${freelancerId}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Public Profile
          </Link>
        </div>
      </div>

      {/* Profile Completion Alert Banner */}
      {data.profileCompletionPercentage < 100 ? (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-tomato/30 bg-tomato-tint p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-near-black">
              Profile completion: {data.profileCompletionPercentage}%
            </p>
            <p className="mt-0.5 text-xs text-charcoal">
              Missing: {data.missingProfileItems.join(" · ")}
            </p>
          </div>
          <Link
            href="/settings/profile"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Complete Profile
          </Link>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Active Contracts</span>
              <Briefcase className="h-4 w-4 text-tomato-ink" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.activeProjectsCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              {kpis.completedProjectsCount} completed projects
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Pending Proposals</span>
              <Send className="h-4 w-4 text-tomato-ink" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.pendingProposalsCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Awaiting client decision
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted uppercase">
              <span>Ready / Revisions</span>
              <ClipboardList className="h-4 w-4 text-warning" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-near-black">
              {kpis.actionRequiredMilestonesCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Unlocked milestones needing deliverable
            </p>
          </CardContent>
        </Card>

        <Card className="border-charcoal/15 bg-near-black text-warm-white">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-warm-white/70 uppercase">
                Simulated Earnings
              </span>
              <SimulatedBadge label="Simulated" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold text-warm-white">
              {formatCents(kpis.totalEarnedSimulatedCents)}
            </p>
            <p className="mt-1 text-xs text-warm-white/70">
              Released on approved milestones
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Action-Required Milestones + Active Projects */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-charcoal/15 lg:col-span-6">
          <CardHeader>
            <CardTitle>Milestones Needing Action</CardTitle>
            <CardDescription>
              Rejected milestones requiring revision appear first, followed by
              upcoming deliverable slots.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.actionMilestones.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
                title="No milestones pending action"
                description="Once a client accepts your proposal, unlocked project milestones will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {data.actionMilestones.map((ms) => (
                  <li
                    key={ms.milestoneId}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {ms.status === "rejected" ? (
                          <Badge variant="danger">
                            <FileWarning className="h-3 w-3" aria-hidden="true" />
                            <span>Revision Needed</span>
                          </Badge>
                        ) : ms.isBlockedByDependency ? (
                          <Badge variant="neutral">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>Locked by Predecessor</span>
                          </Badge>
                        ) : (
                          <Badge variant="tomato">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>Ready to Submit</span>
                          </Badge>
                        )}
                        <span className="font-mono text-xs text-muted">
                          M{ms.sequenceNumber}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-near-black">
                        {ms.milestoneTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-charcoal">
                        {ms.projectTitle} · Due {formatDate(ms.deadline)} ·{" "}
                        <span className="font-mono">
                          {formatCents(ms.agreedAmountCents)}
                        </span>
                      </p>
                    </div>
                    <Link
                      href={`/projects/${ms.projectId}/milestones/${ms.milestoneId}`}
                      className={buttonVariants({
                        variant: ms.isBlockedByDependency ? "outline" : "primary",
                        size: "sm",
                      })}
                    >
                      {ms.status === "rejected"
                        ? "Revise"
                        : ms.isBlockedByDependency
                          ? "Inspect"
                          : "Submit"}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-charcoal/15 lg:col-span-6">
          <CardHeader>
            <CardTitle>Active Projects</CardTitle>
            <CardDescription>
              Progress across your currently assigned milestone contracts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.activeProjects.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
                title="No active projects"
                description="Browse open marketplace projects and submit proposals to start delivering milestones."
              />
            ) : (
              <div className="space-y-4">
                {data.activeProjects.map((project) => (
                  <div
                    key={project.id}
                    className="rounded-xl border border-charcoal/12 bg-paper p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-near-black">
                          {project.title}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-muted">
                          Target deadline {formatDate(project.deadline)}
                        </p>
                      </div>
                      <Link
                        href={`/projects/${project.id}/workspace`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Workspace
                      </Link>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-charcoal">
                          {project.approvedMilestones} of{" "}
                          {project.totalMilestones} milestones approved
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
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bookmarked Projects Preview */}
      <Card className="border-charcoal/15">
        <CardHeader>
          <CardTitle>Saved Projects</CardTitle>
          <CardDescription>
            Projects you bookmarked while browsing the marketplace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.bookmarkedProjects.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
              title="No saved projects yet"
              description="Bookmark open projects from discovery (launching in Stage 10) to revisit and submit proposals."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.bookmarkedProjects.map((bp) => (
                <Link
                  key={bp.projectId}
                  href={`/projects/${bp.projectId}`}
                  className="rounded-xl border border-charcoal/12 bg-paper p-4 transition-colors hover:border-charcoal/30"
                >
                  <Badge variant="tomato" className="mb-2">
                    {bp.categoryName}
                  </Badge>
                  <p className="line-clamp-2 text-sm font-semibold text-near-black">
                    {bp.title}
                  </p>
                  <p className="mt-2 font-mono text-xs text-charcoal">
                    {formatBudgetRange(
                      bp.budgetMinCents,
                      bp.budgetMaxCents,
                      bp.budgetType
                    )}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
