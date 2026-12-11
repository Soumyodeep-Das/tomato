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
  title: "Dashboard",
};

async function DashboardContent() {
  const { profile } = await requireOnboardedPage();

  return (
    <Card className="border-charcoal/20">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="tomato" className="uppercase">
            {profile.role} Workspace
          </Badge>
          <span className="font-mono text-xs text-muted">
            Onboarded in Neon
          </span>
        </div>
        <CardTitle className="mt-2 text-2xl">
          Welcome, {profile.fullName}
        </CardTitle>
        <CardDescription>
          Your Neon application profile and Supabase Auth identity are linked.
          Full role-based dashboards and navigation shell arrive in Stages 7–9.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Link
          href="/settings/profile"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          Edit Profile
        </Link>
        <Link
          href="/settings/account"
          className={buttonVariants({ variant: "outline", size: "md" })}
        >
          Account Settings
        </Link>
        {profile.role === "freelancer" ? (
          <Link
            href={`/freelancers/${profile.id}`}
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            View Public Profile
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <Card className="p-6">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="mt-4 h-8 w-1/2" />
          <Skeleton className="mt-6 h-12 w-72" />
        </Card>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
