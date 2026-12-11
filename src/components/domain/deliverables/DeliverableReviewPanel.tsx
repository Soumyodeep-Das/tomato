"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { reviewDeliverableAction } from "@/server/actions/deliverables";

export function DeliverableReviewPanel({
  deliverableId,
  versionNumber,
}: {
  deliverableId: string;
  versionNumber: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submitDecision(decision: "approved" | "rejected") {
    setError(null);

    if (decision === "rejected" && feedback.trim().length < 10) {
      setError(
        "Please provide at least 10 characters of actionable feedback when requesting a revision."
      );
      return;
    }

    startTransition(async () => {
      const res = await reviewDeliverableAction({
        deliverableId,
        decision,
        feedback,
      });

      if (!res.success) {
        const msg = res.error.fieldErrors?.feedback?.[0] ?? res.error.message;
        setError(msg);
        toast.error(res.error.message);
        return;
      }

      if (decision === "approved") {
        toast.success(`Deliverable v${versionNumber} approved!`);
      } else {
        toast.success(
          `Revision requested on v${versionNumber}. The freelancer can now resubmit.`
        );
      }
      router.refresh();
    });
  }

  return (
    <Card className="border-tomato/35 bg-tomato-tint/35 p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-near-black">
          Client Review Required — Deliverable v{versionNumber}
        </h2>
        <p className="text-xs text-muted">
          Approving marks this milestone complete and unblocks dependent
          milestones. Requesting revision preserves v{versionNumber} in history
          and unlocks resubmission for the freelancer.
        </p>
      </div>

      <div className="space-y-4">
        <Textarea
          label="Review Feedback"
          rows={3}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Optional praise when approving, or specific required changes when requesting a revision (min 10 chars)..."
          error={error ?? undefined}
        />

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => submitDecision("rejected")}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Request Revision
          </Button>
          <Button
            type="button"
            variant="primary"
            isLoading={isPending}
            onClick={() => submitDecision("approved")}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Approve Deliverable
          </Button>
        </div>
      </div>
    </Card>
  );
}
