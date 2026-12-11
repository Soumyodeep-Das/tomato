import { Briefcase, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { ProjectCard } from "@/components/domain/projects/ProjectCard";
import { ProjectFilters } from "@/components/domain/projects/ProjectFilters";
import { buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { projectDiscoveryFilterSchema } from "@/lib/validations/project";
import { searchPublicProjects } from "@/server/dal/projects";
import { getAllCategories, getAllSkills } from "@/server/dal/taxonomy";

function buildPageHref(
  basePath: string,
  params: Record<string, string | string[] | undefined>,
  page: number
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "page") continue;
    if (typeof value === "string" && value.trim()) {
      qs.set(key, value);
    }
  }
  if (page > 1) {
    qs.set("page", String(page));
  }
  const str = qs.toString();
  return str ? `${basePath}?${str}` : basePath;
}

export async function ProjectDiscoveryView({
  basePath,
  freelancerProfileId,
  searchParams,
}: {
  basePath: "/freelancer/all-projects" | "/client/all-projects";
  freelancerProfileId?: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const rawParams = await searchParams;

  const parsedFilters = projectDiscoveryFilterSchema.parse({
    q: typeof rawParams.q === "string" ? rawParams.q : undefined,
    category:
      typeof rawParams.category === "string" ? rawParams.category : undefined,
    skill: typeof rawParams.skill === "string" ? rawParams.skill : undefined,
    budgetType:
      typeof rawParams.budgetType === "string"
        ? rawParams.budgetType
        : undefined,
    minBudget:
      typeof rawParams.minBudget === "string"
        ? rawParams.minBudget
        : undefined,
    maxBudget:
      typeof rawParams.maxBudget === "string"
        ? rawParams.maxBudget
        : undefined,
    status: typeof rawParams.status === "string" ? rawParams.status : undefined,
    sort: typeof rawParams.sort === "string" ? rawParams.sort : undefined,
    page: typeof rawParams.page === "string" ? rawParams.page : undefined,
  });

  const [categories, skills, results] = await Promise.all([
    getAllCategories(),
    getAllSkills(),
    searchPublicProjects(parsedFilters, freelancerProfileId),
  ]);

  return (
    <div className="space-y-8">
      <ProjectFilters
        basePath={basePath}
        categories={categories}
        skills={skills}
        initialValues={{
          q: parsedFilters.q,
          category: parsedFilters.category,
          skill: parsedFilters.skill,
          budgetType: parsedFilters.budgetType,
          minBudget:
            typeof rawParams.minBudget === "string" ? rawParams.minBudget : "",
          maxBudget:
            typeof rawParams.maxBudget === "string" ? rawParams.maxBudget : "",
          status: parsedFilters.status,
          sort: parsedFilters.sort,
        }}
      />

      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          Showing{" "}
          <strong className="font-semibold text-near-black">
            {results.items.length}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-near-black">
            {results.totalCount}
          </strong>{" "}
          project{results.totalCount === 1 ? "" : "s"}
        </span>
        <span className="font-mono text-xs">
          Page {results.currentPage} of {results.totalPages}
        </span>
      </div>

      {results.items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
          title="No projects match your filters"
          description="Try broadening your search keywords, budget range, or category selection."
          action={
            <Link
              href={basePath}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Reset all filters
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {results.items.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              showBookmark={Boolean(freelancerProfileId)}
            />
          ))}
        </div>
      )}

      {results.totalPages > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-center gap-3 pt-4"
        >
          {results.currentPage > 1 ? (
            <Link
              href={buildPageHref(basePath, rawParams, results.currentPage - 1)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
          ) : null}

          <span className="font-mono text-xs text-muted">
            Page {results.currentPage} / {results.totalPages}
          </span>

          {results.currentPage < results.totalPages ? (
            <Link
              href={buildPageHref(basePath, rawParams, results.currentPage + 1)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
