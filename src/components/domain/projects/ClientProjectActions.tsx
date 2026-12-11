"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import {
  closeProjectAction,
  publishProjectAction,
} from "@/server/actions/projects";

export function ClientProjectActions({
  projectId,
  status,
  projectTitle,
}: {
  projectId: string;
  status: "draft" | "open" | "in_progress" | "completed" | "closed";
  projectTitle: string;
}) {
  const router = useRouter();
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handlePublish() {
    setBusy(true);
    try {
      const res = await publishProjectAction(projectId);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Project published to marketplace.");
      router.refresh();
    } catch {
      toast.error("Unable to publish project.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClose() {
    setBusy(true);
    try {
      const res = await closeProjectAction(projectId);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Project closed.");
      setCloseDialogOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to close project.");
    } finally {
      setBusy(false);
    }
  }

  if (status !== "draft" && status !== "open") {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {status === "draft" ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={busy}
            onClick={handlePublish}
          >
            Publish Project
          </Button>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => setCloseDialogOpen(true)}
        >
          Close Project
        </Button>
      </div>

      <Dialog
        open={closeDialogOpen}
        onClose={() => setCloseDialogOpen(false)}
        title="Close project?"
        description={`Closing "${projectTitle}" removes it from the marketplace and automatically rejects any pending proposals.`}
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            autoFocus
            onClick={() => setCloseDialogOpen(false)}
          >
            Keep Open
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={busy}
            onClick={handleClose}
          >
            Confirm Close
          </Button>
        </div>
      </Dialog>
    </>
  );
}
