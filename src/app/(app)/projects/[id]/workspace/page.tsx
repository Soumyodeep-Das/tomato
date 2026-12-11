import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileWarning,
  GitCommitHorizontal,
  History,
  Lock,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { DeleteMilestoneButton } from "@/components/domain/milestones/DeleteMilestoneButton";
import { MilestoneFormDialog } from "@/components/domain/milestones/MilestoneFormDialog";
import { ProjectReviewForm } from "@/components/domain/reviews/ProjectReviewForm";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatCents, formatDate } from "@/lib/format";
import { evaluateMilestoneReadiness } from "@/lib/validations/milestone";
import { requireOnboardedPage } from "@/server/auth";
import { getProjectWorkspaceData } from "@/server/dal/milestones";

export const metadata: Metadata = {
  title: "Project Workspace",
};

const MILESTONE_BADGE = {
  pending: { label: "Pending", variant: "neutral" as const },
  submitted: { label: "In Review", variant: "warning" as const },
  approved: { label: "Approved", variant: "success" as const },
  rejected: { label: "Revision Requested", variant: "danger" as const },
};

async function WorkspaceContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const { profile } = await requireOnboardedPage();
  const data = await getProjectWorkspaceData(id, profile.id);

  if (!data.found) {
    notFound();
  }
  if (!data.isParticipant) {
    forbidden();
  }

  const { project, milestones, progress, activities, isOwner } = data;

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <Card className="border-charcoal/20">
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    project.status === "completed" ? "success" : "tomato"
                  }
                  className="uppercase"
                >
                  {project.status.replace("_", " ")}
                </Badge>
                <SimulatedBadge label="Simulated Payment Tracking" />
              </div>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-near-black sm:text-3xl">
                {project.title}
              </h1>
              <p className="mt-1 text-sm text-charcoal">
                Client: <strong>{project.clientName}</strong> · Freelancer:{" "}
                <strong>{project.freelancerName}</strong> · Target deadline{" "}
                <span className="font-mono">{formatDate(project.deadline)}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/projects/${project.id}/history`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span>Project History</span>
              </Link>
              {isOwner && project.status === "in_progress" ? (
                <MilestoneFormDialog
                  projectId={project.id}
                  predecessorOptions={milestones.map((m) => ({
                    id: m.id,
                    sequenceNumber: m.sequenceNumber,
                    title: m.title,
                  }))}
                />
              ) : null}
            </div>
          </div>

          {/* Overall Progress & Totals */}
          <div className="mt-6 grid gap-6 border-t border-charcoal/12 pt-5 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-charcoal">
                  Overall Progress ({progress.approvedCount} of{" "}
                  {progress.totalCount} milestones approved)
                </span>
                <span className="font-mono font-bold text-near-black">
                  {progress.progressPercent}%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone">
                <div
                  className="h-full bg-tomato transition-all"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-4 sm:col-span-6">
              <div>
                <dt className="text-[11px] font-medium text-muted uppercase">
                  Agreed Total
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-near-black">
                  {formatCents(progress.totalAgreedCents)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-muted uppercase">
                  Released (Sim.)
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-success">
                  {formatCents(progress.totalReleasedSimulatedCents)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-muted uppercase">
                  Pending Review
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-near-black">
                  {progress.pendingReviewCount}
                </dd>
              </div>
            </dl>
          </div>
        </CardContent>
      </Card>

      {data.isOwner && project.status === "completed" && !data.hasReview ? (
        <ProjectReviewForm
          projectId={project.id}
          freelancerName={project.freelancerName}
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Milestone Timeline */}
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-xl font-bold tracking-tight text-near-black">
            Milestone Plan & Dependencies
          </h2>

          {milestones.map((ms) => {
            const meta = MILESTONE_BADGE[ms.status];
            const readiness = evaluateMilestoneReadiness(ms, milestones);
            const canEditOrDelete =
              isOwner &&
              project.status === "in_progress" &&
              ms.status === "pending" &&
              ms.deliverableCount === 0;

            return (
              <Card key={ms.id} className="border-charcoal/15">
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-tomato-ink">
                          M{ms.sequenceNumber}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        {readiness.isBlockedByDependency &&
                        readiness.blockingMilestone ? (
                          <Badge variant="neutral">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>
                              Requires M
                              {readiness.blockingMilestone.sequenceNumber}{" "}
                              approved
                            </span>
                          </Badge>
                        ) : null}
                        {ms.simulatedPayment ? (
                          <SimulatedBadge
                            label={`${ms.simulatedPayment.referenceCode} Released`}
                          />
                        ) : null}
                      </div>

                      <h3 className="text-lg font-semibold text-near-black">
                        {ms.title}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-bold text-near-black">
                        {formatCents(ms.agreedAmountCents)}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-muted">
                        <CalendarClock
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Due {formatDate(ms.deadline)}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-charcoal">
                    {ms.description}
                  </p>

                  {ms.latestDeliverable ? (
                    <div className="rounded-lg border border-charcoal/12 bg-paper px-3.5 py-2.5 text-xs text-charcoal">
                      Latest submission:{" "}
                      <strong className="font-mono text-near-black">
                        v{ms.latestDeliverable.versionNumber}
                      </strong>{" "}
                      ({ms.latestDeliverable.status.replace("_", " ")}) ·{" "}
                      {formatDate(ms.latestDeliverable.submittedAt)}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/10 pt-3">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      {ms.status === "approved" ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Approved
                        </span>
                      ) : ms.status === "rejected" ? (
                        <span className="inline-flex items-center gap-1 text-danger">
                          <FileWarning
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Revision needed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {ms.status === "submitted"
                            ? "Awaiting client decision"
                            : readiness.isBlockedByDependency
                              ? "Locked by dependency"
                              : "Ready for submission"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canEditOrDelete ? (
                        <>
                          <MilestoneFormDialog
                            projectId={project.id}
                            predecessorOptions={milestones
                              .filter(
                                (cand) =>
                                  cand.sequenceNumber < ms.sequenceNumber
                              )
                              .map((cand) => ({
                                id: cand.id,
                                sequenceNumber: cand.sequenceNumber,
                                title: cand.title,
                              }))}
                            editInitial={{
                              id: ms.id,
                              title: ms.title,
                              description: ms.description,
                              agreedAmountCents: ms.agreedAmountCents,
                              deadlineDate: ms.deadline
                                .toISOString()
                                .slice(0, 10),
                              dependsOnMilestoneId: ms.dependsOnMilestoneId,
                            }}
                          />
                          {milestones.length > 1 ? (
                            <DeleteMilestoneButton
                              milestoneId={ms.id}
                              milestoneTitle={ms.title}
                            />
                          ) : null}
                        </>
                      ) : null}

                      <Link
                        href={`/projects/${project.id}/milestones/${ms.id}`}
                        className={buttonVariants({
                          variant:
                            (isOwner && ms.status === "submitted") ||
                            (!isOwner && readiness.canFreelancerSubmit)
                              ? "primary"
                              : "outline",
                          size: "sm",
                        })}
                      >
                        {isOwner && ms.status === "submitted"
                          ? "Review Deliverable"
                          : !isOwner && ms.status === "rejected"
                            ? "Resubmit Deliverable"
                            : !isOwner && readiness.canFreelancerSubmit
                              ? "Submit Deliverable"
                              : "Open Milestone"}
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Activity Timeline */}
        <aside className="space-y-4 lg:col-span-4">
          <Card className="border-charcoal/15">
            <CardHeader>
              <CardTitle className="text-lg">Activity Timeline</CardTitle>
              <CardDescription>
                Immutable audit history for this project.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="text-xs text-muted">No activity recorded yet.</p>
              ) : (
                <ol className="space-y-4">
                  {activities.map((act) => (
                    <li key={act.id} className="flex gap-3 text-xs">
                      <GitCommitHorizontal
                        className="mt-0.5 h-4 w-4 shrink-0 text-tomato-ink"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-medium text-near-black">
                          {act.summary}
                        </p>
                        <p className="mt-0.5 text-muted">
                          {act.actorName} · {formatDate(act.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
