import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-tomato text-near-black hover:bg-tomato-hover border border-tomato font-semibold shadow-xs",
  secondary:
    "bg-near-black text-warm-white hover:bg-charcoal border border-near-black font-medium",
  outline:
    "bg-warm-white text-near-black hover:bg-paper border border-charcoal/25 font-medium",
  ghost:
    "bg-transparent text-charcoal hover:bg-paper border border-transparent font-medium",
  danger:
    "bg-danger text-warm-white hover:bg-danger/90 border border-danger font-medium",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm rounded-md gap-1.5",
  md: "min-h-11 px-4 py-2 text-sm rounded-lg gap-2",
  lg: "min-h-12 px-6 py-3 text-base rounded-lg gap-2.5",
};

/**
 * Generates consistent TOMATO button classes for both <button> and <Link>.
 */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  type = "button",
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}
