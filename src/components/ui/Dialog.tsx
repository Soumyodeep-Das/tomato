"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  lightDismiss?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Accessible native <dialog> modal following top-layer showModal() semantics
 * with progressive closedby="any" and pointer-outside fallback.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  lightDismiss = true,
  className,
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsideDialog = (clientX: number, clientY: number): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      {...(lightDismiss ? { closedby: "any" } : { closedby: "none" })}
      onClose={() => {
        const dialog = dialogRef.current;
        if (dialog) {
          dialog.returnValue = "";
        }
        onClose();
      }}
      onCancel={(e) => {
        if (!lightDismiss) {
          e.preventDefault();
        }
      }}
      onPointerDown={(e) => {
        if (!lightDismiss || "closedBy" in HTMLDialogElement.prototype) return;
        pressedOutsideRef.current = isOutsideDialog(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (!lightDismiss || "closedBy" in HTMLDialogElement.prototype) return;
        if (
          pressedOutsideRef.current &&
          isOutsideDialog(e.clientX, e.clientY)
        ) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
      className={cn(
        "w-[min(92vw,32rem)] rounded-xl border border-charcoal/20 bg-warm-white p-0 text-near-black shadow-2xl",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 px-6 py-4">
        <div>
          <h1
            id={titleId}
            className="text-lg font-semibold tracking-tight text-near-black"
          >
            {title}
          </h1>
          {description ? (
            <p id={descriptionId} className="mt-1 text-sm text-muted">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-charcoal transition-colors hover:bg-paper cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}
