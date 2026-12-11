"use client";

import { MailCheck } from "lucide-react";
import { useActionState } from "react";
import { OAuthButton } from "@/components/domain/auth/OAuthButton";
import { PasswordInput } from "@/components/domain/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { type AuthActionState, registerAction } from "@/server/actions/auth";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_STATE
  );

  if (state.status === "success" && state.requiresEmailVerification) {
    return (
      <div
        role="status"
        className="rounded-xl border border-success/30 bg-success-tint p-5 text-center"
      >
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warm-white text-success border border-success/25">
          <MailCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-near-black">
          Verify your email
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
          We sent a confirmation link to{" "}
          <span className="font-semibold text-near-black">{state.email}</span>.
          Open the link to activate your account and complete onboarding.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <OAuthButton nextPath="/dashboard" label="Continue with Google" />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-charcoal/15" />
        <span className="mx-3 shrink text-xs font-medium text-muted uppercase">
          Or create with email
        </span>
        <div className="grow border-t border-charcoal/15" />
      </div>

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-sm text-danger"
        >
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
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

        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          hint="Minimum 8 characters with at least one letter and one number."
          placeholder="Create a strong password"
          required
          minLength={8}
          error={state.fieldErrors?.password}
        />

        <PasswordInput
          label="Confirm password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          minLength={8}
          error={state.fieldErrors?.confirmPassword}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isPending}
          className="w-full"
        >
          {isPending ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </div>
  );
}
