import {
  Briefcase,
  ExternalLink,
  Star,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatCents, formatDate } from "@/lib/format";
import { getAvatarPublicUrl } from "@/lib/storage";
import { getPublicFreelancerProfile } from "@/server/dal/profiles";

export const metadata: Metadata = {
  title: "Freelancer Profile",
};

const AVAILABILITY_BADGE = {
  available: { label: "Available for work", variant: "success" as const },
  busy: { label: "Busy / limited capacity", variant: "warning" as const },
  unavailable: { label: "Unavailable", variant: "neutral" as const },
};

const EXPERIENCE_LABEL = {
  entry: "Entry Level",
  intermediate: "Intermediate",
  expert: "Expert",
};

async function FreelancerProfileContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const profile = await getPublicFreelancerProfile(id);
  if (!profile) {
    notFound();
  }

  const avatarUrl = getAvatarPublicUrl(profile.avatarPath);
  const availability = AVAILABILITY_BADGE[profile.availabilityStatus];
  const initials = profile.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Card */}
      <Card className="border-charcoal/20">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-charcoal/20 bg-paper text-xl font-bold text-near-black">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={`${profile.fullName} avatar`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials || "F"}</span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={availability.variant}>
                    {availability.label}
                  </Badge>
                  <Badge variant="neutral">
                    {EXPERIENCE_LABEL[profile.experienceLevel]}
                  </Badge>
                </div>
                <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-near-black sm:text-3xl">
                  {profile.fullName}
                </h1>
                <p className="mt-1 text-base font-medium text-charcoal">
                  {profile.headline}
                </p>
              </div>
            </div>

            {profile.portfolioUrl ? (
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-charcoal/25 bg-warm-white px-4 py-2 text-sm font-medium text-near-black hover:bg-paper"
              >
                <span>Portfolio</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-charcoal/12 pt-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Hourly Rate
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-near-black">
                {profile.hourlyRateCents
                  ? `${formatCents(profile.hourlyRateCents)}/hr`
                  : "Flexible"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Project Rate
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-near-black">
                {profile.projectRateCents
                  ? `From ${formatCents(profile.projectRateCents)}`
                  : "Per scope"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Completed Projects
              </dt>
              <dd className="mt-1 font-mono text-base font-semibold text-near-black">
                {profile.completedProjectsCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted uppercase">
                Client Rating
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-semibold text-near-black">
                <Star className="h-4 w-4 text-tomato-ink" aria-hidden="true" />
                <span>
                  {Number(profile.ratingAvg).toFixed(1)} ({profile.reviewsCount})
                </span>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal">
                {profile.bio}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Verified Client Reviews</CardTitle>
            </CardHeader>
            <CardContent>
              {profile.reviews.length === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
                  title="No completed project reviews yet"
                  description="Reviews appear here once clients approve all project milestones and submit post-completion feedback."
                />
              ) : (
                <div className="space-y-4">
                  {profile.reviews.map((review) => (
                    <div
                      key={review.id}
                      className="rounded-lg border border-charcoal/12 bg-paper p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-near-black">
                          {review.projectTitle}
                        </span>
                        <Badge variant="tomato" className="font-mono">
                          {review.rating}/5 ★
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-charcoal">
                        {review.comment}
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        {review.clientName}
                        {review.companyName ? ` · ${review.companyName}` : ""} ·{" "}
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <Badge key={skill.id} variant="neutral">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-paper">
            <CardHeader>
              <CardTitle className="text-base">Member Since</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-sm text-charcoal">
                {formatDate(profile.createdAt)}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function FreelancerPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <FreelancerProfileContent params={params} />
    </Suspense>
  );
}
