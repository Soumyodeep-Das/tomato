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
  title: "Client Dashboard",
};

async function ClientDashboardStub() {
  const { profile } = await requireOnboardedPage("client");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="tomato" className="mb-2 font-mono uppercase">
            Client Workspace
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-near-black">
            Welcome back, {profile.fullName}
          </h1>
        </div>
      </div>

      <Card className="border-charcoal/20">
        <CardHeader>
          <CardTitle>Client Command Center Ready</CardTitle>
          <CardDescription>
            Role-protected routing and navigation shell are active. Full
            project metrics, pending proposal queues, and deliverable review
            lists arrive in Stages 8 & 10.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/settings/profile"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Edit Client Profile
          </Link>
          <Link
            href="/settings/account"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Account & Security
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ClientDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      }
    >
      <ClientDashboardStub />
    </Suspense>
  );
}
