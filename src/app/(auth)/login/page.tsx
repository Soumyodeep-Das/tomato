import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/domain/auth/AuthCard";
import { LoginForm } from "@/components/domain/auth/LoginForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { sanitizeRedirectPath } from "@/lib/validations/auth";

export const metadata: Metadata = {
  title: "Sign In",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : undefined;
  const rawError = typeof params.error === "string" ? params.error : undefined;

  return (
    <LoginForm
      nextPath={sanitizeRedirectPath(rawNext)}
      callbackError={rawError}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthCard
      title="Sign in to TOMATO"
      description="Access your client or freelancer milestone workspace."
      footer={
        <>
          New to TOMATO?{" "}
          <Link
            href="/register"
            className="font-semibold text-tomato-ink hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
