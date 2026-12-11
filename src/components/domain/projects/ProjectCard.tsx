import { Calendar, Clock, FileText } from "lucide-react";
import Link from "next/link";
import { BookmarkButton } from "@/components/domain/projects/BookmarkButton";
import { Badge } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { formatBudgetRange, formatDate } from "@/lib/format";
import type { DiscoveryProjectCard } from "@/server/dal/projects";

const STATUS_META = {
  draft: { label: "Draft", variant: "neutral" as const },
  open: { label: "Open", variant: "tomato" as const },
  in_progress: { label: "In Progress", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  closed: { label: "Closed", variant: "neutral" as const },
};

export function ProjectCard({
  project,
  showBookmark,
}: {
  project: DiscoveryProjectCard;
  showBookmark: boolean;
}) {
  const statusMeta = STATUS_META[project.status];

  return (
    <Card className="flex flex-col justify-between border-charcoal/15 transition-colors hover:border-charcoal/35">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="tomato">{project.categoryName}</Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          {showBookmark ? (
            <BookmarkButton
              projectId={project.id}
              initialBookmarked={project.isBookmarked}
            />
          ) : null}
        </div>

        <Link href={`/projects/${project.id}`} className="group mt-2 block">
          <CardTitle className="leading-snug group-hover:text-tomato-ink">
            {project.title}
          </CardTitle>
        </Link>

        <p className="text-xs text-muted">
          Posted by {project.clientName}
          {project.companyName ? ` · ${project.companyName}` : ""}
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="line-clamp-3 text-sm leading-relaxed text-charcoal">
          {project.description}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {project.skills.slice(0, 5).map((skill) => (
            <Badge key={skill.id} variant="neutral">
              {skill.name}
            </Badge>
          ))}
          {project.skills.length > 5 ? (
            <Badge variant="neutral">+{project.skills.length - 5}</Badge>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="bg-paper/45">
        <div>
          <span className="block text-[10px] font-medium text-muted uppercase">
            {project.budgetType === "fixed" ? "Fixed Budget" : "Hourly Rate"}
          </span>
          <span className="font-mono text-sm font-semibold text-near-black">
            {formatBudgetRange(
              project.budgetMinCents,
              project.budgetMaxCents,
              project.budgetType
            )}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1 font-mono">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {project.expectedDurationDays}d
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(project.deadline)}
          </span>
          <span className="hidden items-center gap-1 font-mono sm:inline-flex">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {project.proposalsCount}
          </span>
        </div>
      </CardFooter>
    </Card>
  );
}
