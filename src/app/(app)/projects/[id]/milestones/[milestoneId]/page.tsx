import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  RotateCcw,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { DeliverableReviewPanel } from "@/components/domain/deliverables/DeliverableReviewPanel";
import { DeliverableSubmissionForm } from "@/components/domain/deliverables/DeliverableSubmissionForm";
import { formatCents, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getMilestoneWorkbenchData } from "@/server/dal/deliverables";

export const metadata: Metadata = {
  title: "Milestone Deliverables",
};

const MILESTONE_BADGE: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  pending: { label: "Pending", variant: "neutral" },
  submitted: { label: "Submitted for Review", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Revision Requested", variant: "danger" },
};

const DELIVERABLE_BADGE: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  pending_review: { label: "Pending Review", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Revision Requested", variant: "danger" },
};

export default function MilestoneDeliverablePage({
  params,
}: {
  params: Promise<{ id: string; milestoneId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <MilestoneDeliverableBody params={params} />
    </Suspense>
  );
}

async function MilestoneDeliverableBody({
  params,
}: {
  params: Promise<{ id: string; milestoneId: string }>;
}) {
  const { id: projectId, milestoneId } = await params;
  const ctx = await requireOnboardedPage();

  const data = await getMilestoneWorkbenchData(
    projectId,
    milestoneId,
    ctx.profile.id
  );

  if (!data.isParticipant && data.found) {
    forbidden();
  }
  if (!data.found || !data.isParticipant) {
    notFound();
  }

  const {
    project,
    milestone,
    predecessor,
    isBlockedByDependency,
    isOwner,
    isAssignedFreelancer,
    simulatedPayment,
    deliverables,
  } = data;

  const badge = MILESTONE_BADGE[milestone.status] ?? {
    label: milestone.status,
    variant: "neutral" as BadgeVariant,
  };

  const pendingDeliverable = deliverables.find(
    (d) => d.status === "pending_review"
  );

  const canFreelancerSubmit =
    isAssignedFreelancer &&
    project.status === "in_progress" &&
    !isBlockedByDependency &&
    (milestone.status === "pending" || milestone.status === "rejected");

  const nextVersion =
    deliverables.length > 0
      ? Math.max(...deliverables.map((d) => d.versionNumber)) + 1
      : 1;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/projects/${project.id}/workspace`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-near-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {project.title} Workspace
        </Link>
      </div>

      {/* Milestone Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-paper px-2 py-0.5 font-mono text-xs font-semibold text-near-black">
                M{milestone.sequenceNumber}
              </span>
              <Badge variant={badge.variant}>{badge.label}</Badge>
              {isBlockedByDependency && predecessor ? (
                <Badge variant="danger">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Blocked until M{predecessor.sequenceNumber} approved
                </Badge>
              ) : null}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-near-black">
              {milestone.title}
            </h1>
            <p className="max-w-3xl text-sm text-charcoal whitespace-pre-line">
              {milestone.description}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 text-right">
            <span className="font-mono text-xl font-bold text-near-black">
              {formatCents(milestone.agreedAmountCents)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Due {formatDate(milestone.deadline)}
            </span>
            {simulatedPayment ? (
              <div className="mt-1">
                <SimulatedBadge label={`Simulated: ${simulatedPayment.referenceCode}`} />
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Dependency Lock Alert */}
      {isBlockedByDependency && predecessor ? (
        <Card className="border-danger/30 bg-danger-tint/40 p-5">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-near-black">
                Milestone Dependency Locked
              </h2>
              <p className="mt-1 text-sm text-charcoal">
                Deliverables for M{milestone.sequenceNumber} cannot be submitted
                until prerequisite milestone{" "}
                <Link
                  href={`/projects/${project.id}/milestones/${predecessor.id}`}
                  className="font-semibold underline hover:text-tomato-ink"
                >
                  M{predecessor.sequenceNumber}: {predecessor.title}
                </Link>{" "}
                is approved (current status: {predecessor.status}).
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Freelancer Submission Form */}
      {canFreelancerSubmit ? (
        <DeliverableSubmissionForm
          milestoneId={milestone.id}
          nextVersion={nextVersion}
          isResubmission={milestone.status === "rejected"}
        />
      ) : null}

      {isAssignedFreelancer && milestone.status === "submitted" ? (
        <Card className="border-warning/30 bg-warning-tint/40 p-5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-near-black">
            <Clock className="h-4 w-4 text-warning" aria-hidden="true" />
            Deliverable v{deliverables[0]?.versionNumber ?? 1} is awaiting client
            review. You can submit a revision if the client requests changes.
          </div>
        </Card>
      ) : null}

      {/* Client Review Panel */}
      {isOwner && pendingDeliverable ? (
        <DeliverableReviewPanel
          deliverableId={pendingDeliverable.id}
          versionNumber={pendingDeliverable.versionNumber}
        />
      ) : null}

      {/* Versioned Submission & Decision History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="history-heading"
            className="text-lg font-semibold text-near-black"
          >
            Submission History ({deliverables.length}{" "}
            {deliverables.length === 1 ? "version" : "versions"})
          </h2>
        </div>

        {deliverables.length === 0 ? (
          <Card className="p-6 text-sm text-muted">
            No deliverables have been submitted for this milestone yet.
          </Card>
        ) : (
          <div className="space-y-4">
            {deliverables.map((del) => {
              const delBadge = DELIVERABLE_BADGE[del.status] ?? {
                label: del.status,
                variant: "neutral" as BadgeVariant,
              };
              const links = Array.isArray(del.externalLinks)
                ? (del.externalLinks as Array<{ label: string; url: string }>)
                : [];

              return (
                <Card key={del.id} className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded bg-near-black px-2 py-0.5 font-mono text-xs font-semibold text-warm-white">
                        v{del.versionNumber}
                      </span>
                      <Badge variant={delBadge.variant}>{delBadge.label}</Badge>
                    </div>
                    <span className="text-xs text-muted">
                      Submitted {formatDate(del.submittedAt)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm text-charcoal whitespace-pre-line">
                      {del.description}
                    </p>
                    {del.submissionNotes ? (
                      <div className="rounded-md bg-paper p-3 text-xs text-charcoal">
                        <span className="font-semibold text-near-black">
                          Revision / Walkthrough Notes:{" "}
                        </span>
                        {del.submissionNotes}
                      </div>
                    ) : null}
                  </div>

                  {links.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        External Links
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {links.map((lnk, idx) => (
                          <li key={`${lnk.url}-${idx}`}>
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-warm-white px-3 py-1.5 text-xs font-medium text-near-black hover:border-tomato hover:text-tomato-ink"
                            >
                              <ExternalLink
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {lnk.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {del.attachments.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        Private File Attachments
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {del.attachments.map((att) => (
                          <li key={att.id}>
                            <a
                              href={`/api/deliverables/${del.id}/files/${att.id}`}
                              className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-paper px-3 py-1.5 text-xs font-medium text-near-black hover:border-tomato hover:text-tomato-ink"
                            >
                              <FileText
                                className="h-3.5 w-3.5 text-muted"
                                aria-hidden="true"
                              />
                              <span>{att.fileName}</span>
                              <Download
                                className="h-3.5 w-3.5 text-muted"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {del.review ? (
                    <div
                      className={
                        del.review.decision === "approved"
                          ? "rounded-lg border border-success/25 bg-success-tint/40 p-4"
                          : "rounded-lg border border-danger/25 bg-danger-tint/40 p-4"
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-near-black">
                          {del.review.decision === "approved" ? (
                            <CheckCircle2
                              className="h-4 w-4 text-success"
                              aria-hidden="true"
                            />
                          ) : (
                            <RotateCcw
                              className="h-4 w-4 text-danger"
                              aria-hidden="true"
                            />
                          )}
                          Reviewed by {del.review.reviewerName} —{" "}
                          {del.review.decision === "approved"
                            ? "Approved"
                            : "Revision Requested"}
                        </span>
                        <span className="text-xs text-muted">
                          {formatDate(del.review.reviewedAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-charcoal whitespace-pre-line">
                        {del.review.feedback}
                      </p>
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
