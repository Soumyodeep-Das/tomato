"use client";

import { Eye, EyeOff } from "lucide-react";
import { type InputHTMLAttributes, useId, useState } from "react";
import { cn } from "@/lib/cn";

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  hint?: string;
  error?: string;
}

export function PasswordInput({
  label,
  hint,
  error,
  id,
  required,
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-near-black">
          {label}
          {required ? (
            <span className="ml-0.5 text-tomato-ink" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-charcoal hover:bg-paper cursor-pointer"
        >
          {visible ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show</span>
            </>
          )}
        </button>
      </div>
      {hint ? (
        <span id={hintId} className="text-xs text-muted">
          {hint}
        </span>
      ) : null}
      <input
        id={inputId}
        type={visible ? "text" : "password"}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-11 w-full rounded-lg border bg-warm-white px-3.5 py-2.5 text-base text-near-black placeholder:text-muted/70 transition-colors",
          error
            ? "border-danger focus-visible:outline-danger"
            : "border-charcoal/25 hover:border-charcoal/45",
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
