"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/domain/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import {
  type AuthActionState,
  resetPasswordAction,
} from "@/server/actions/auth";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-sm text-danger"
        >
          {state.message}
        </div>
      ) : null}

      <PasswordInput
        label="New password"
        name="password"
        autoComplete="new-password"
        hint="Minimum 8 characters with at least one letter and one number."
        placeholder="Enter a new password"
        required
        minLength={8}
        error={state.fieldErrors?.password}
      />

      <PasswordInput
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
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
        {isPending ? "Updating password..." : "Update password"}
      </Button>
    </form>
  );
}
