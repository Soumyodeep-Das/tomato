import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  GitCommitHorizontal,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProjectReviewForm } from "@/components/domain/reviews/ProjectReviewForm";
import { formatCents, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getProjectHistoryData } from "@/server/dal/payments";

export const metadata: Metadata = {
  title: "Project History & Simulated Ledger",
};

export default function ProjectHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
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
      <ProjectHistoryBody params={params} />
    </Suspense>
  );
}

async function ProjectHistoryBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = await params;
  const ctx = await requireOnboardedPage();

  const data = await getProjectHistoryData(projectId, ctx.profile.id);
  if (!data.isParticipant && data.found) {
    forbidden();
  }
  if (!data.found || !data.isParticipant) {
    notFound();
  }

  const {
    project,
    isOwner,
    milestones,
    simulatedPayments,
    review,
    activities,
  } = data;

  const totalSimReleased = simulatedPayments
    .filter((p) => p.status === "released_simulated")
    .reduce((acc, p) => acc + p.amountCents, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.id}/workspace`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-near-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Project Workspace
        </Link>
        <SimulatedBadge label="Academic Payment Simulation" />
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge
              variant={project.status === "completed" ? "success" : "warning"}
            >
              {project.status === "completed" ? "Completed" : "In Progress"}
            </Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-near-black">
              {project.title} — History & Simulated Payments
            </h1>
            <p className="mt-1 text-sm text-muted">
              Client: {project.clientName} · Freelancer:{" "}
              {project.freelancerName}
              {project.completedAt
                ? ` · Completed ${formatDate(project.completedAt)}`
                : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted">
              Total Simulated Released
            </p>
            <p className="font-mono text-2xl font-bold text-near-black">
              {formatCents(totalSimReleased)}
            </p>
          </div>
        </div>
      </Card>

      {/* Review CTA or Published Review */}
      {isOwner && project.status === "completed" && !review ? (
        <ProjectReviewForm
          projectId={project.id}
          freelancerName={project.freelancerName}
        />
      ) : null}

      {review ? (
        <Card className="border-charcoal/15 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-near-black">
              Client Project Review
            </h2>
            <div className="inline-flex items-center gap-1 rounded-md bg-tomato-tint px-2.5 py-1 text-xs font-semibold text-tomato-ink">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{review.rating} / 5</span>
            </div>
          </div>
          <p className="mt-2 text-sm text-charcoal whitespace-pre-line">
            {review.comment}
          </p>
          <p className="mt-2 text-xs text-muted">
            Submitted on {formatDate(review.createdAt)}
          </p>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Completed Milestones & Simulated Payments */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="border-charcoal/15">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg">
                  Simulated Payment Ledger
                </CardTitle>
                <SimulatedBadge />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {simulatedPayments.length === 0 ? (
                <p className="text-sm text-muted">
                  No simulated payment records created yet. Records are logged
                  as each milestone is approved.
                </p>
              ) : (
                simulatedPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-3.5"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-near-black">
                        {pay.referenceCode}
                      </p>
                      <p className="text-sm font-medium text-near-black">
                        M{pay.milestoneSequence}: {pay.milestoneTitle}
                      </p>
                      <p className="text-xs text-muted">
                        Released (Simulated) ·{" "}
                        {formatDate(pay.completedAt ?? pay.createdAt)}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-near-black">
                      {formatCents(pay.amountCents)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-charcoal/15">
            <CardHeader>
              <CardTitle className="text-lg">Milestone Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {milestones.map((ms) => (
                <Link
                  key={ms.id}
                  href={`/projects/${project.id}/milestones/${ms.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-charcoal/10 bg-warm-white p-3 hover:border-tomato/40"
                >
                  <div className="flex items-center gap-2.5">
                    {ms.status === "approved" ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="font-mono text-xs font-bold text-tomato-ink">
                      M{ms.sequenceNumber}
                    </span>
                    <span className="text-sm font-medium text-near-black">
                      {ms.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={ms.status === "approved" ? "success" : "neutral"}
                    >
                      {ms.status}
                    </Badge>
                    <span className="font-mono text-xs font-semibold text-near-black">
                      {formatCents(ms.agreedAmountCents)}
                    </span>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Full Audit Trail */}
        <Card className="border-charcoal/15 lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Audit Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <p className="text-xs text-muted">No events recorded yet.</p>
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
      </div>
    </div>
  );
}
