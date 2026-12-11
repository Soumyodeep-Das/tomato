import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";

export const metadata: Metadata = {
  title: "Freelancer Dashboard",
};

async function FreelancerDashboardStub() {
  const { profile } = await requireOnboardedPage("freelancer");

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="tomato" className="mb-2 font-mono uppercase">
          Freelancer Workspace
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Welcome back, {profile.fullName}
        </h1>
      </div>

      <Card className="border-charcoal/20">
        <CardHeader>
          <CardTitle>Freelancer Workspace Ready</CardTitle>
          <CardDescription>
            Role-protected routing and navigation shell are active. Full
            KPI summaries, availability controls, active milestone queues, and
            project discovery arrive in Stages 9 & 10.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href={`/freelancers/${profile.id}`}
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            View Public Profile
          </Link>
          <Link
            href="/settings/profile"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Edit Skills & Rates
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function FreelancerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      }
    >
      <FreelancerDashboardStub />
    </Suspense>
  );
}
