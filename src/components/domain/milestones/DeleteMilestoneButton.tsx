"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { deleteMilestoneAction } from "@/server/actions/milestones";

export function DeleteMilestoneButton({
  milestoneId,
  milestoneTitle,
}: {
  milestoneId: string;
  milestoneTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    setBusy(true);
    try {
      const res = await deleteMilestoneAction(milestoneId);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Milestone removed.");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to delete milestone.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Remove</span>
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Remove pending milestone?"
        description={`Remove "${milestoneTitle}" from the milestone plan?`}
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={busy}
            onClick={handleDelete}
          >
            Remove Milestone
          </Button>
        </div>
      </Dialog>
    </>
  );
}
