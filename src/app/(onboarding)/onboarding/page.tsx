import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingWizard } from "@/components/domain/profile/OnboardingWizard";
import { Skeleton } from "@/components/ui/Skeleton";
import { requirePageAuth } from "@/server/auth";
import { getAllSkills } from "@/server/dal/taxonomy";

export const metadata: Metadata = {
  title: "Complete Onboarding",
};

async function OnboardingContent() {
  const { authUser, profile } = await requirePageAuth();

  if (profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  const skills = await getAllSkills();

  return (
    <OnboardingWizard email={authUser.email ?? ""} skills={skills} />
  );
}

export default function OnboardingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Set up your TOMATO workspace
        </h1>
        <p className="mt-2 text-base text-charcoal">
          Select your role and complete your profile to start publishing
          projects or submitting proposals.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        }
      >
        <OnboardingContent />
      </Suspense>
    </div>
  );
}
