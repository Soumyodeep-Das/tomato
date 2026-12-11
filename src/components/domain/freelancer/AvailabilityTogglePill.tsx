"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { updateAvailabilityAction } from "@/server/actions/availability";

const OPTIONS: Array<{
  value: "available" | "busy" | "unavailable";
  label: string;
  dotClass: string;
}> = [
  { value: "available", label: "Available", dotClass: "bg-success" },
  { value: "busy", label: "Busy", dotClass: "bg-warning" },
  { value: "unavailable", label: "Unavailable", dotClass: "bg-muted" },
];

export function AvailabilityTogglePill({
  initialStatus,
}: {
  initialStatus: "available" | "busy" | "unavailable";
}) {
  const [status, setStatus] = useState(initialStatus);
  const [updating, setUpdating] = useState(false);

  async function handleSelect(nextStatus: "available" | "busy" | "unavailable") {
    if (nextStatus === status || updating) return;
    const prev = status;
    setStatus(nextStatus);
    setUpdating(true);

    try {
      const result = await updateAvailabilityAction(nextStatus);
      if (!result.success) {
        setStatus(prev);
        toast.error(result.error.message);
        return;
      }
      toast.success(`Availability updated to ${nextStatus}.`);
    } catch {
      setStatus(prev);
      toast.error("Failed to update availability.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div
      role="group"
      aria-label="Availability status"
      className="inline-flex items-center gap-1 rounded-lg border border-charcoal/20 bg-warm-white p-1"
    >
      {OPTIONS.map((option) => {
        const active = status === option.value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={updating}
            aria-pressed={active}
            onClick={() => handleSelect(option.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
              active
                ? "bg-near-black text-warm-white"
                : "text-charcoal hover:bg-paper"
            )}
          >
            <span
              className={cn("h-2 w-2 rounded-full", option.dotClass)}
              aria-hidden="true"
            />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
