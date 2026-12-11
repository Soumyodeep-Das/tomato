"use client";

import { Plus, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import {
  createMilestoneAction,
  updateMilestoneAction,
} from "@/server/actions/milestones";

export interface MilestoneOption {
  id: string;
  sequenceNumber: number;
  title: string;
}

export interface MilestoneEditInitial {
  id: string;
  title: string;
  description: string;
  agreedAmountCents: number;
  deadlineDate: string;
  dependsOnMilestoneId: string | null;
}

export function MilestoneFormDialog({
  projectId,
  predecessorOptions,
  editInitial,
}: {
  projectId: string;
  predecessorOptions: MilestoneOption[];
  editInitial?: MilestoneEditInitial;
}) {
  const router = useRouter();
  const isEditing = Boolean(editInitial);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(editInitial?.title ?? "");
  const [description, setDescription] = useState(
    editInitial?.description ?? ""
  );
  const [amountDollars, setAmountDollars] = useState(
    editInitial
      ? String(Math.round(editInitial.agreedAmountCents / 100))
      : ""
  );
  const [deadlineDate, setDeadlineDate] = useState(
    editInitial?.deadlineDate ?? ""
  );
  const [dependsOnId, setDependsOnId] = useState(
    editInitial?.dependsOnMilestoneId ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});

    try {
      const res = isEditing && editInitial
        ? await updateMilestoneAction({
            milestoneId: editInitial.id,
            title,
            description,
            agreedAmountCents: amountDollars,
            deadline: deadlineDate,
            dependsOnMilestoneId: dependsOnId || null,
          })
        : await createMilestoneAction({
            projectId,
            title,
            description,
            agreedAmountCents: amountDollars,
            deadline: deadlineDate,
            dependsOnMilestoneId: dependsOnId || null,
          });

      if (!res.success) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        toast.error(res.error.message);
        return;
      }

      toast.success(
        isEditing ? "Milestone updated." : "Milestone added to project."
      );
      setOpen(false);
      if (!isEditing) {
        setTitle("");
        setDescription("");
        setAmountDollars("");
        setDeadlineDate("");
        setDependsOnId("");
      }
      router.refresh();
    } catch {
      toast.error("Unable to save milestone.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={isEditing ? "outline" : "primary"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        {isEditing ? (
          <>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Milestone</span>
          </>
        )}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={isEditing ? "Edit Pending Milestone" : "Add Project Milestone"}
        description="Define clear acceptance scope, amount, deadline, and predecessor dependency."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Milestone title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., API Integration & Test Coverage"
            error={fieldErrors.title?.[0]}
          />

          <Textarea
            label="Description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={fieldErrors.description?.[0]}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Agreed amount (USD)"
              type="number"
              min="1"
              step="1"
              required
              value={amountDollars}
              onChange={(e) => setAmountDollars(e.target.value)}
              error={fieldErrors.agreedAmountCents?.[0]}
            />

            <Input
              label="Deadline"
              type="date"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              error={fieldErrors.deadline?.[0]}
            />
          </div>

          <Select
            label="Depends on predecessor (optional)"
            value={dependsOnId}
            onChange={(e) => setDependsOnId(e.target.value)}
            options={[
              { label: "No predecessor required", value: "" },
              ...predecessorOptions.map((m) => ({
                label: `M${m.sequenceNumber} · ${m.title}`,
                value: m.id,
              })),
            ]}
            error={fieldErrors.dependsOnMilestoneId?.[0]}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Milestone"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
