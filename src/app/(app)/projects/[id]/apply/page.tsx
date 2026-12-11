import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ProposalForm } from "@/components/domain/proposals/ProposalForm";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatBudgetRange, formatDate } from "@/lib/format";
import { requireOnboardedPage } from "@/server/auth";
import { getProjectDetail } from "@/server/dal/projects";
import { getActiveProposalForProject } from "@/server/dal/proposals";

export const metadata: Metadata = {
  title: "Submit Proposal",
};

async function ApplyContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const { profile } = await requireOnboardedPage("freelancer");
  const [project, activeProposal] = await Promise.all([
    getProjectDetail(id, { profileId: profile.id, role: "freelancer" }),
    getActiveProposalForProject(profile.id, id),
  ]);

  if (!project) {
    notFound();
  }

  if (project.status !== "open") {
    return (
      <Card className="border-warning/35 bg-warning-tint">
        <CardHeader>
          <CardTitle>Project Not Accepting Proposals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            This project is currently <strong>{project.status}</strong> and is
            no longer open for new proposals.
          </p>
          <Link
            href="/freelancer/all-projects"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Browse Open Projects
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (activeProposal) {
    return (
      <Card className="border-charcoal/20">
        <CardHeader>
          <CardTitle>Active Proposal Already Submitted</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            You already have a <strong>{activeProposal.status}</strong> proposal
            on &ldquo;{project.title}&rdquo;.
          </p>
          <Link
            href="/freelancer/proposals"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            View My Proposals
          </Link>
        </CardContent>
      </Card>
    );
  }

  const suggestedDollars = Math.max(
    1,
    Math.round((project.budgetMinCents + project.budgetMaxCents) / 200)
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <ProposalForm
          projectId={project.id}
          suggestedBudgetDollars={suggestedDollars}
          suggestedDurationDays={project.expectedDurationDays}
        />
      </div>

      <aside className="lg:col-span-4">
        <Card className="sticky top-24 border-charcoal/15 bg-paper">
          <CardHeader>
            <Badge variant="tomato" className="w-fit">
              {project.categoryName}
            </Badge>
            <CardTitle className="mt-2 text-lg">{project.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-charcoal">
            <div>
              <span className="block font-medium text-muted uppercase">
                Client Budget
              </span>
              <span className="font-mono text-sm font-semibold text-near-black">
                {formatBudgetRange(
                  project.budgetMinCents,
                  project.budgetMaxCents,
                  project.budgetType
                )}
              </span>
            </div>
            <div>
              <span className="block font-medium text-muted uppercase">
                Target Deadline
              </span>
              <span className="font-mono text-sm text-near-black">
                {formatDate(project.deadline)} ({project.expectedDurationDays}d)
              </span>
            </div>
            <p className="line-clamp-5 leading-relaxed">{project.description}</p>
            <Link
              href={`/projects/${project.id}`}
              className="inline-block font-medium text-tomato-ink hover:underline"
            >
              View full project brief
            </Link>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

export default function ApplyToProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Submit a Proposal
        </h1>
        <p className="mt-1 text-sm text-charcoal">
          Propose your total price, estimated timeline, and itemized milestone
          deliverables.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <Skeleton className="h-96 rounded-xl lg:col-span-8" />
            <Skeleton className="h-64 rounded-xl lg:col-span-4" />
          </div>
        }
      >
        <ApplyContent params={params} />
      </Suspense>
    </div>
  );
}
