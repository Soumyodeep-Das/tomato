"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { withdrawProposalAction } from "@/server/actions/proposals";

export function WithdrawProposalButton({
  proposalId,
  projectTitle,
}: {
  proposalId: string;
  projectTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleWithdraw() {
    setBusy(true);
    try {
      const res = await withdrawProposalAction(proposalId);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Proposal withdrawn.");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to withdraw proposal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        Withdraw
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Withdraw proposal?"
        description={`Are you sure you want to withdraw your pending proposal for "${projectTitle}"?`}
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            onClick={() => setOpen(false)}
          >
            Keep Proposal
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={busy}
            onClick={handleWithdraw}
          >
            Confirm Withdraw
          </Button>
        </div>
      </Dialog>
    </>
  );
}
