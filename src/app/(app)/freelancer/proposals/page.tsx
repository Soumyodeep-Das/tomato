import { Send } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { WithdrawProposalButton } from "@/components/domain/proposals/WithdrawProposalButton";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { formatCents, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getFreelancerProposals } from "@/server/dal/proposals";

export const metadata: Metadata = {
  title: "My Proposals",
};

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "withdrawn", label: "Withdrawn" },
] as const;

const STATUS_BADGE = {
  pending: { label: "Pending", variant: "warning" as const },
  accepted: { label: "Accepted", variant: "success" as const },
  rejected: { label: "Rejected", variant: "danger" as const },
  withdrawn: { label: "Withdrawn", variant: "neutral" as const },
};

async function ProposalsTrackerContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { profile } = await requireOnboardedPage("freelancer");
  const params = await searchParams;
  const raw = typeof params.status === "string" ? params.status : "all";
  const filter = TABS.some((t) => t.key === raw)
    ? (raw as (typeof TABS)[number]["key"])
    : "all";

  const rows = await getFreelancerProposals(profile.id, filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = filter === tab.key;
          return (
            <Link
              key={tab.key}
              href={
                tab.key === "all"
                  ? "/freelancer/proposals"
                  : `/freelancer/proposals?status=${tab.key}`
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
          icon={<Send className="h-5 w-5" aria-hidden="true" />}
          title="No proposals found"
          description="Browse open projects and submit a structured milestone proposal to start working with clients."
          action={
            <Link
              href="/freelancer/all-projects"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Browse Projects
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {rows.map((proposal) => {
            const meta = STATUS_BADGE[proposal.status];
            return (
              <Card key={proposal.id} className="border-charcoal/15">
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <Badge variant="neutral">{proposal.categoryName}</Badge>
                        <span className="font-mono text-xs text-muted">
                          Submitted {formatDate(proposal.submittedAt)}
                        </span>
                      </div>

                      <Link
                        href={`/projects/${proposal.projectId}`}
                        className="block text-lg font-semibold text-near-black hover:text-tomato-ink"
                      >
                        {proposal.projectTitle}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {proposal.status === "pending" ? (
                        <WithdrawProposalButton
                          proposalId={proposal.id}
                          projectTitle={proposal.projectTitle}
                        />
                      ) : null}
                      {proposal.status === "accepted" ? (
                        <Link
                          href={`/projects/${proposal.projectId}/workspace`}
                          className={buttonVariants({
                            variant: "primary",
                            size: "sm",
                          })}
                        >
                          <span className="text-paper">Open Workspace</span>
                        </Link>
                      ) : null}
                    </div>
                  </div>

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
                      <span className="text-muted">Milestones: </span>
                      <strong className="text-near-black">
                        {proposal.milestones.length}
                      </strong>
                    </div>
                  </div>

                  <p className="line-clamp-3 text-sm leading-relaxed text-charcoal">
                    {proposal.coverLetter}
                  </p>

                  {proposal.milestones.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {proposal.milestones.map((ms) => (
                        <div
                          key={ms.id}
                          className="rounded-lg border border-charcoal/10 bg-paper p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-tomato-ink">
                              M{ms.sequenceNumber}
                            </span>
                            <span className="font-mono font-semibold text-near-black">
                              {formatCents(ms.amountCents)}
                            </span>
                          </div>
                          <p className="mt-1 font-medium text-near-black">
                            {ms.title}
                          </p>
                        </div>
                      ))}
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

export default function FreelancerProposalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            My Proposals
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Track submitted bids, milestone breakdowns, and client decisions.
          </p>
        </div>
        <Link
          href="/freelancer/all-projects"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <span className="text-paper">Find Projects</span>
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        }
      >
        <ProposalsTrackerContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
