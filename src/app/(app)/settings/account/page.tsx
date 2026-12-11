import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ChangePasswordCard } from "@/components/domain/profile/ChangePasswordCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { signOutAction } from "@/server/actions/auth";
import { requireOnboardedPage } from "@/server/auth";

export const metadata: Metadata = {
  title: "Account Settings",
};

async function AccountSettingsContent() {
  const { authUser, profile } = await requireOnboardedPage();

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <Card className="border-charcoal/20">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-lg">Identity & Role</CardTitle>
              <Badge variant="dark" className="uppercase">
                {profile.role}
              </Badge>
            </div>
            <CardDescription>
              Authentication is managed by Supabase Auth; your workspace role is
              stored in Neon PostgreSQL.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
              <p className="text-xs font-medium text-muted uppercase">
                Verified Email
              </p>
              <p className="mt-1 text-sm font-medium text-near-black">
                {authUser.email}
              </p>
            </div>

            <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-near-black uppercase">
                <Lock className="h-3.5 w-3.5 text-tomato-ink" aria-hidden="true" />
                <span>Immutable Role Policy</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-charcoal">
                Your account is permanently bound to the{" "}
                <strong className="text-near-black">{profile.role}</strong> role
                to preserve project ownership, proposal integrity, and audit
                history.
              </p>
            </div>
          </CardContent>
        </Card>

        <ChangePasswordCard />
      </div>

      <aside className="lg:col-span-5">
        <Card className="border-charcoal/20">
          <CardHeader>
            <CardTitle className="text-lg">Active Session</CardTitle>
            <CardDescription>
              Sign out of TOMATO on this browser.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={signOutAction}>
              <Button type="submit" variant="secondary" size="md">
                Sign out
              </Button>
            </form>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

export default function AccountSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-near-black">
          Account Settings
        </h1>
        <p className="mt-1.5 text-sm text-charcoal">
          Review your verified identity, role lock status, and password settings.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-72 rounded-xl lg:col-span-7" />
            <Skeleton className="h-44 rounded-xl lg:col-span-5" />
          </div>
        }
      >
        <AccountSettingsContent />
      </Suspense>
    </div>
  );
}
