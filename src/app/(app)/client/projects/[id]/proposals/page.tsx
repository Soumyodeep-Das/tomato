import { Inbox, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ClientProposalActions } from "@/components/domain/proposals/ClientProposalActions";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatBudgetRange, formatCents, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getProjectProposalsForClient } from "@/server/dal/proposals";

export const metadata: Metadata = {
  title: "Evaluate Proposals",
};

const PROPOSAL_BADGE = {
  pending: { label: "Pending", variant: "warning" as const },
  accepted: { label: "Accepted", variant: "success" as const },
  rejected: { label: "Rejected", variant: "danger" as const },
  withdrawn: { label: "Withdrawn", variant: "neutral" as const },
};

async function ProjectProposalsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const { profile } = await requireOnboardedPage("client");
  const { project, isOwner, proposals } = await getProjectProposalsForClient(
    id,
    profile.id
  );

  if (!project) {
    notFound();
  }
  if (!isOwner) {
    forbidden();
  }

  return (
    <div className="space-y-6">
      <Card className="border-charcoal/15 bg-paper">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <Badge variant="tomato" className="mb-1.5 font-mono uppercase">
              {project.status}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-near-black">
              Proposals for {project.title}
            </h1>
            <p className="mt-1 font-mono text-xs text-muted">
              Budget:{" "}
              {formatBudgetRange(
                project.budgetMinCents,
                project.budgetMaxCents,
                project.budgetType
              )}{" "}
              · Target deadline {formatDate(project.deadline)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/projects/${project.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Project Brief
            </Link>
            {project.status === "in_progress" ||
            project.status === "completed" ? (
              <Link
                href={`/projects/${project.id}/workspace`}
                className={buttonVariants({ variant: "primary", size: "sm" })}
              >
                <span className="text-paper">Open Workspace</span>
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {proposals.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" aria-hidden="true" />}
          title="No proposals received yet"
          description="Once freelancers apply to this project, you can inspect their milestone plans, ratings, and select a winner here."
        />
      ) : (
        <div className="space-y-5">
          {proposals.map((proposal) => {
            const meta = PROPOSAL_BADGE[proposal.status];
            return (
              <Card key={proposal.id} className="border-charcoal/20">
                <CardHeader className="pb-4">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <span className="font-mono text-xs text-muted">
                          Submitted {formatDate(proposal.submittedAt)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-baseline gap-3">
                        <CardTitle className="text-xl">
                          <Link
                            href={`/freelancers/${proposal.freelancerId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-tomato-ink hover:underline"
                          >
                            {proposal.freelancerName}
                          </Link>
                        </CardTitle>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-charcoal">
                          <Star
                            className="h-3.5 w-3.5 text-tomato-ink"
                            aria-hidden="true"
                          />
                          {Number(proposal.ratingAvg).toFixed(1)} (
                          {proposal.reviewsCount}) ·{" "}
                          {proposal.completedProjectsCount} completed
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-charcoal">
                        {proposal.headline}
                      </p>
                    </div>

                    {project.status === "open" && proposal.status === "pending" ? (
                      <ClientProposalActions
                        proposalId={proposal.id}
                        freelancerName={proposal.freelancerName}
                        proposedPriceCents={proposal.proposedPriceCents}
                        milestoneCount={proposal.milestones.length}
                      />
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-6 border-y border-charcoal/10 py-3 font-mono text-xs">
                    <div>
                      <span className="text-muted">Proposed Price: </span>
                      <strong className="text-near-black">
                        {formatCents(proposal.proposedPriceCents)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted">Estimated Duration: </span>
                      <strong className="text-near-black">
                        {proposal.estimatedDurationDays} days
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted">Experience: </span>
                      <strong className="capitalize text-near-black">
                        {proposal.experienceLevel}
                      </strong>
                    </div>
                  </div>

                  {proposal.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {proposal.skills.map((skill) => (
                        <Badge key={skill} variant="neutral">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Cover Letter
                    </h3>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-charcoal">
                      {proposal.coverLetter}
                    </p>
                  </div>

                  {proposal.milestones.length > 0 ? (
                    <div>
                      <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                        Proposed Milestones ({proposal.milestones.length})
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {proposal.milestones.map((ms) => (
                          <div
                            key={ms.id}
                            className="rounded-lg border border-charcoal/12 bg-paper p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-mono font-semibold text-tomato-ink">
                                M{ms.sequenceNumber}
                              </span>
                              <span className="font-mono font-semibold text-near-black">
                                {formatCents(ms.amountCents)}
                                {ms.dueDaysOffset
                                  ? ` · Day ${ms.dueDaysOffset}`
                                  : ""}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-near-black">
                              {ms.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-charcoal">
                              {ms.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ClientProjectProposalsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <ProjectProposalsContent params={params} />
    </Suspense>
  );
}
