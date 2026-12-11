import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectForm } from "@/components/domain/projects/ProjectForm";
import { buttonVariants } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";
import { getAllCategories, getAllSkills } from "@/server/dal/taxonomy";

export const metadata: Metadata = {
  title: "Post a Project",
};

async function NewProjectLoader() {
  await requireOnboardedPage("client");
  const [categories, skills] = await Promise.all([
    getAllCategories(),
    getAllSkills(),
  ]);

  return <ProjectForm categories={categories} skills={skills} />;
}

export default function NewProjectPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            Post a Project
          </h1>
          <p className="mt-1 text-sm text-charcoal">
            Define scope, required skills, budget range, and deadline to attract
            structured proposals.
          </p>
        </div>
        <Link
          href="/client/projects"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Back to My Projects
        </Link>
      </div>

      <Suspense
        fallback={<Skeleton className="h-[34rem] w-full rounded-xl" />}
      >
        <NewProjectLoader />
      </Suspense>
    </div>
  );
}
