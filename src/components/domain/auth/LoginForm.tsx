"use client";

import Link from "next/link";
import { useActionState } from "react";
import { OAuthButton } from "@/components/domain/auth/OAuthButton";
import { PasswordInput } from "@/components/domain/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { type AuthActionState, loginAction } from "@/server/actions/auth";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function LoginForm({
  nextPath,
  callbackError,
}: {
  nextPath: string;
  callbackError?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE
  );

  const bannerError =
    state.status === "error" && state.message
      ? state.message
      : callbackError === "auth_callback_failed"
        ? "Your verification or sign-in link expired or is invalid. Please try again."
        : undefined;

  return (
    <div className="space-y-5">
      <OAuthButton nextPath={nextPath} label="Sign in with Google" />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-charcoal/15" />
        <span className="mx-3 shrink text-xs font-medium text-muted uppercase">
          Or with email
        </span>
        <div className="grow border-t border-charcoal/15" />
      </div>

      {bannerError ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-sm text-danger"
        >
          {bannerError}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="you@company.com"
          required
          error={state.fieldErrors?.email}
        />

        <div className="space-y-1.5">
          <PasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            error={state.fieldErrors?.password}
          />
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-tomato-ink hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isPending}
          className="w-full text-paper"
        >
          {isPending ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
