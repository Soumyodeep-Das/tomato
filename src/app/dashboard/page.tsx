import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/server/actions/auth";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function AuthenticatedSessionView() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <Card className="w-full max-w-xl border-charcoal/20">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge variant="success">Verified Supabase Session</Badge>
          <span className="font-mono text-xs text-muted">Stage 3 Auth</span>
        </div>
        <CardTitle className="mt-2 text-2xl">
          Signed in as {user.email}
        </CardTitle>
        <CardDescription>
          Your Supabase identity is active. Neon PostgreSQL role onboarding
          (Client vs. Freelancer) and role-specific dashboards connect in Stages
          5–7.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-lg border border-charcoal/15 bg-paper p-4">
          <p className="text-xs font-medium text-muted uppercase">
            Supabase User UUID
          </p>
          <p className="mt-1 font-mono text-sm break-all text-near-black">
            {user.id}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Return to marketplace
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="secondary" size="md">
              Sign out
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-16">
      <Suspense
        fallback={
          <Card className="w-full max-w-xl p-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-4 h-8 w-3/4" />
            <Skeleton className="mt-6 h-20 w-full" />
          </Card>
        }
      >
        <AuthenticatedSessionView />
      </Suspense>
    </main>
  );
}
