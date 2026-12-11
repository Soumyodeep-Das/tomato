import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "neutral"
  | "tomato"
  | "success"
  | "warning"
  | "danger"
  | "dark";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-paper text-charcoal border-charcoal/15",
  tomato: "bg-tomato-tint text-tomato-ink border-tomato/30",
  success: "bg-success-tint text-success border-success/25",
  warning: "bg-warning-tint text-warning border-warning/25",
  danger: "bg-danger-tint text-danger border-danger/25",
  dark: "bg-near-black text-warm-white border-near-black",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        BADGE_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
