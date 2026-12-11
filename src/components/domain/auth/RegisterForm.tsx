"use client";

import { useActionState } from "react";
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

  return (
    <div className="space-y-5">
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
          className="w-full text-paper"
        >
          {isPending ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </div>
  );
}
