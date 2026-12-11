import type { Metadata } from "next";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ClientProjectActions } from "@/components/domain/projects/ClientProjectActions";
import { ProjectForm } from "@/components/domain/projects/ProjectForm";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";
import { getProjectDetail } from "@/server/dal/projects";
import { getAllCategories, getAllSkills } from "@/server/dal/taxonomy";

export const metadata: Metadata = {
  title: "Edit Project",
};

async function EditProjectLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const { profile } = await requireOnboardedPage("client");
  const [project, categories, skills] = await Promise.all([
    getProjectDetail(id, { profileId: profile.id, role: "client" }),
    getAllCategories(),
    getAllSkills(),
  ]);

  if (!project) {
    notFound();
  }

  if (!project.isOwner) {
    forbidden();
  }

  if (project.status !== "draft" && project.status !== "open") {
    return (
      <Card className="border-warning/35 bg-warning-tint">
        <CardHeader>
          <CardTitle>Project Scope Locked</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            Projects in <strong>{project.status}</strong> status cannot have
            their budget or core contract scope edited.
          </p>
          <Link
            href={`/projects/${project.id}`}
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            View Project
          </Link>
        </CardContent>
      </Card>
    );
  }

  const deadlineDate = project.deadline.toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View Project
        </Link>
        <ClientProjectActions
          projectId={project.id}
          status={project.status}
          projectTitle={project.title}
        />
      </div>

      <ProjectForm
        categories={categories}
        skills={skills}
        initialValues={{
          id: project.id,
          title: project.title,
          description: project.description,
          categoryId: project.categoryId,
          skillIds: project.skills.map((s) => s.id),
          budgetType: project.budgetType,
          budgetMinDollars: String(Math.round(project.budgetMinCents / 100)),
          budgetMaxDollars: String(Math.round(project.budgetMaxCents / 100)),
          deadlineDate,
          expectedDurationDays: String(project.expectedDurationDays),
          status: project.status,
          attachments: project.attachments.map((a) => ({
            fileName: a.fileName,
            storagePath: a.storagePath,
            mimeType: a.mimeType,
            fileSizeBytes: a.fileSizeBytes,
          })),
        }}
      />
    </div>
  );
}

export default function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Edit Project
        </h1>
        <p className="mt-1 text-sm text-charcoal">
          Update specifications while the project is still a draft or open for
          proposals.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-[34rem] w-full rounded-xl" />}>
        <EditProjectLoader params={params} />
      </Suspense>
    </div>
  );
}
