import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EditClientProfileForm } from "@/components/domain/profile/EditClientProfileForm";
import { EditFreelancerProfileForm } from "@/components/domain/profile/EditFreelancerProfileForm";
import { ProfileCompletionCard } from "@/components/domain/profile/ProfileCompletionCard";
import { buttonVariants } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  calculateClientProfileCompletion,
  calculateFreelancerProfileCompletion,
} from "@/lib/validations/profile";
import { requireOnboardedPage } from "@/server/auth";
import { getFullProfileById } from "@/server/dal/profiles";
import { getAllSkills } from "@/server/dal/taxonomy";

export const metadata: Metadata = {
  title: "Profile Settings",
};

async function ProfileSettingsContent() {
  const { profile: authProfile } = await requireOnboardedPage();
  const [fullProfile, allSkills] = await Promise.all([
    getFullProfileById(authProfile.id),
    authProfile.role === "freelancer" ? getAllSkills() : Promise.resolve([]),
  ]);

  if (!fullProfile) {
    return null;
  }

  if (fullProfile.role === "freelancer" && fullProfile.freelancer) {
    const completion = calculateFreelancerProfileCompletion({
      fullName: fullProfile.fullName,
      avatarPath: fullProfile.avatarPath,
      headline: fullProfile.freelancer.headline,
      bio: fullProfile.freelancer.bio,
      portfolioUrl: fullProfile.freelancer.portfolioUrl,
      hourlyRateCents: fullProfile.freelancer.hourlyRateCents,
      projectRateCents: fullProfile.freelancer.projectRateCents,
      skillCount: fullProfile.skills.length,
    });

    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EditFreelancerProfileForm
            initialData={{
              fullName: fullProfile.fullName,
              avatarPath: fullProfile.avatarPath,
              headline: fullProfile.freelancer.headline,
              bio: fullProfile.freelancer.bio,
              experienceLevel: fullProfile.freelancer.experienceLevel,
              hourlyRateCents: fullProfile.freelancer.hourlyRateCents,
              projectRateCents: fullProfile.freelancer.projectRateCents,
              portfolioUrl: fullProfile.freelancer.portfolioUrl,
              availabilityStatus: fullProfile.freelancer.availabilityStatus,
              skillIds: fullProfile.skills.map((s) => s.id),
            }}
            skills={allSkills}
          />
        </div>
        <aside className="space-y-4 lg:col-span-4">
          <ProfileCompletionCard completion={completion} />
          <Link
            href={`/freelancers/${fullProfile.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "w-full",
            })}
          >
            View Public Freelancer Profile
          </Link>
        </aside>
      </div>
    );
  }

  const completion = calculateClientProfileCompletion({
    fullName: fullProfile.fullName,
    avatarPath: fullProfile.avatarPath,
    companyName: fullProfile.client?.companyName,
    description: fullProfile.client?.description,
    websiteUrl: fullProfile.client?.websiteUrl,
  });

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <EditClientProfileForm
          initialData={{
            fullName: fullProfile.fullName,
            avatarPath: fullProfile.avatarPath,
            companyName: fullProfile.client?.companyName ?? null,
            description: fullProfile.client?.description ?? "",
            websiteUrl: fullProfile.client?.websiteUrl ?? null,
          }}
        />
      </div>
      <aside className="lg:col-span-4">
        <ProfileCompletionCard completion={completion} />
      </aside>
    </div>
  );
}

export default function ProfileSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Profile Settings
        </h1>
        <p className="mt-1.5 text-sm text-charcoal">
          Manage how clients and collaborators see your TOMATO profile.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <Skeleton className="h-96 rounded-xl lg:col-span-8" />
            <Skeleton className="h-44 rounded-xl lg:col-span-4" />
          </div>
        }
      >
        <ProfileSettingsContent />
      </Suspense>
    </div>
  );
}
