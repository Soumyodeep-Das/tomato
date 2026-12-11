import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/domain/auth/AuthCard";
import { ResetPasswordForm } from "@/components/domain/auth/ResetPasswordForm";
import { buttonVariants } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Set New Password",
};

async function ResetPasswordGate() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return (
      <div className="space-y-4 text-center">
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger"
        >
          Your recovery link is missing or expired. Please request a fresh
          password reset email.
        </div>
        <Link
          href="/forgot-password"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          Request new reset link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      description="Set a strong password for your TOMATO account."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        }
      >
        <ResetPasswordGate />
      </Suspense>
    </AuthCard>
  );
}
