import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Paperclip,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { BookmarkButton } from "@/components/domain/projects/BookmarkButton";
import { ClientProjectActions } from "@/components/domain/projects/ClientProjectActions";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatBudgetRange, formatDate } from "@/lib/format";
import { getAuthenticatedContext } from "@/server/auth";
import { getProjectDetail } from "@/server/dal/projects";

export const metadata: Metadata = {
  title: "Project Details",
};

const STATUS_META = {
  draft: { label: "Draft", variant: "neutral" as const },
  open: { label: "Open for Proposals", variant: "tomato" as const },
  in_progress: { label: "In Progress", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  closed: { label: "Closed", variant: "neutral" as const },
};

async function ProjectDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const authCtx = await getAuthenticatedContext();
  const caller = authCtx?.profile?.onboardingCompleted
    ? { profileId: authCtx.profile.id, role: authCtx.profile.role }
    : null;

  const project = await getProjectDetail(id, caller);
  if (!project) {
    notFound();
  }

  const statusMeta = STATUS_META[project.status];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={
          caller?.role === "client"
            ? "/client/all-projects"
            : "/freelancer/all-projects"
        }
        className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal hover:text-near-black"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to projects</span>
      </Link>

      {/* Header Card */}
      <Card className="border-charcoal/20">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="tomato">{project.categoryName}</Badge>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                <span className="font-mono text-xs text-muted">
                  {project.proposalsCount} proposal
                  {project.proposalsCount === 1 ? "" : "s"}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-near-black sm:text-3xl">
                {project.title}
              </h1>

              <p className="text-sm text-muted">
                Published by{" "}
                <strong className="font-medium text-near-black">
                  {project.clientName}
                </strong>
                {project.companyName ? ` · ${project.companyName}` : ""} ·{" "}
                {formatDate(project.publishedAt ?? project.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {caller?.role === "freelancer" ? (
                <BookmarkButton
                  projectId={project.id}
                  initialBookmarked={project.isBookmarked}
                  size="md"
                />
              ) : null}

              {project.isOwner ? (
                <>
                  {(project.status === "draft" || project.status === "open") ? (
                    <Link
                      href={`/client/projects/${project.id}/edit`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Edit Scope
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
                      Review Proposals ({project.proposalsCount})
                    </Link>
                  ) : null}
                  {(project.status === "in_progress" ||
                    project.status === "completed") ? (
                    <Link
                      href={`/projects/${project.id}/workspace`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                      })}
                    >
                      <span className="text-paper">Open Workspace</span>
                    </Link>
                  ) : null}
                </>
              ) : project.isAssignedFreelancer ? (
                <Link
                  href={`/projects/${project.id}/workspace`}
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  Open Milestone Workspace
                </Link>
              ) : caller?.role === "freelancer" && project.status === "open" ? (
                project.callerProposal ? (
                  <Link
                    href="/freelancer/proposals"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                    })}
                  >
                    Proposal Submitted ({project.callerProposal.status})
                  </Link>
                ) : (
                  <Link
                    href={`/projects/${project.id}/apply`}
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                    })}
                  >
                    Submit Proposal
                  </Link>
                )
              ) : !caller && project.status === "open" ? (
                <Link
                  href={`/login?next=/projects/${project.id}`}
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  Sign in to Apply
                </Link>
              ) : null}
            </div>
          </div>

          {project.isOwner ? (
            <div className="mt-5 border-t border-charcoal/10 pt-4">
              <ClientProjectActions
                projectId={project.id}
                status={project.status}
                projectTitle={project.title}
              />
            </div>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-charcoal/12 pt-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                {project.budgetType === "fixed"
                  ? "Fixed Budget Range"
                  : "Hourly Range"}
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-near-black">
                {formatBudgetRange(
                  project.budgetMinCents,
                  project.budgetMaxCents,
                  project.budgetType
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Target Deadline
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-semibold text-near-black">
                <Calendar className="h-4 w-4 text-muted" aria-hidden="true" />
                {formatDate(project.deadline)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Expected Duration
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-semibold text-near-black">
                <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
                {project.expectedDurationDays} days
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Proposals
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-semibold text-near-black">
                <FileText className="h-4 w-4 text-muted" aria-hidden="true" />
                {project.proposalsCount}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Project Scope & Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal">
                {project.description}
              </p>
            </CardContent>
          </Card>

          {project.attachments.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Specification Attachments</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {project.attachments.map((att) => (
                    <li
                      key={att.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Paperclip
                          className="h-4 w-4 shrink-0 text-muted"
                          aria-hidden="true"
                        />
                        <span className="truncate text-sm font-medium text-near-black">
                          {att.fileName}
                        </span>
                        <span className="font-mono text-xs text-muted">
                          ({Math.max(1, Math.round(att.fileSizeBytes / 1024))} KB)
                        </span>
                      </div>
                      <a
                        href={`/api/projects/${project.id}/attachments/${att.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Required Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {project.skills.map((skill) => (
                  <Badge key={skill.id} variant="neutral">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-paper">
            <CardHeader>
              <CardTitle className="text-base">About the Client</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm font-semibold text-near-black">
                  {project.clientName}
                </p>
                {project.companyName ? (
                  <p className="text-xs text-muted">{project.companyName}</p>
                ) : null}
              </div>
              <p className="text-xs leading-relaxed text-charcoal">
                {project.clientDescription}
              </p>
              {project.clientWebsiteUrl ? (
                <a
                  href={project.clientWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-tomato-ink hover:underline"
                >
                  <span>Visit website</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <Skeleton className="h-60 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
