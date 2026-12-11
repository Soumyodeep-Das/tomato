"use client";

import { Mail } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  type AuthActionState,
  forgotPasswordAction,
} from "@/server/actions/auth";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="rounded-xl border border-success/30 bg-success-tint p-5 text-center"
      >
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-success/25 bg-warm-white text-success">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-near-black">
          Check your inbox
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
          {state.message}
        </p>
      </div>
    );
  }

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

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isPending}
        className="w-full"
      >
        {isPending ? "Sending link..." : "Send reset link"}
      </Button>
    </form>
  );
}
