"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { formatCents } from "@/lib/format";
import {
  acceptProposalAction,
  rejectProposalAction,
} from "@/server/actions/proposals";

export function ClientProposalActions({
  proposalId,
  freelancerName,
  proposedPriceCents,
  milestoneCount,
}: {
  proposalId: string;
  freelancerName: string;
  proposedPriceCents: number;
  milestoneCount: number;
}) {
  const router = useRouter();
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleAccept() {
    setBusy(true);
    try {
      const res = await acceptProposalAction(proposalId);
      if (res && !res.success) {
        toast.error(res.error.message);
        setBusy(false);
        return;
      }
      toast.success("Proposal accepted and project milestones initialized.");
    } catch (err) {
      if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) {
        throw err;
      }
      toast.error("Unable to accept proposal.");
      setBusy(false);
    }
  }

  async function handleReject() {
    setBusy(true);
    try {
      const res = await rejectProposalAction(proposalId);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Proposal declined.");
      setRejectOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to reject proposal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => setRejectOpen(true)}
        >
          Decline
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={busy}
          onClick={() => setAcceptOpen(true)}
        >
          Accept Proposal
        </Button>
      </div>

      <Dialog
        open={acceptOpen}
        onClose={() => setAcceptOpen(false)}
        title="Accept winning proposal?"
        description={`Accepting ${freelancerName}'s proposal (${formatCents(proposedPriceCents)}, ${milestoneCount} milestone${milestoneCount === 1 ? "" : "s"}) will assign them to the project, automatically decline all other pending proposals, and initialize the milestone workspace.`}
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            disabled={busy}
            onClick={() => setAcceptOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={busy}
            onClick={handleAccept}
          >
            {busy ? "Accepting..." : "Confirm & Assign Freelancer"}
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Decline proposal?"
        description={`Decline ${freelancerName}'s proposal for this project?`}
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            disabled={busy}
            onClick={() => setRejectOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={busy}
            onClick={handleReject}
          >
            {busy ? "Declining..." : "Decline Proposal"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
