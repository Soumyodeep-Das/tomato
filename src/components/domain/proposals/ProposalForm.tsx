"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { formatCents } from "@/lib/format";
import { submitProposalAction } from "@/server/actions/proposals";

interface MilestoneDraft {
  id: string;
  title: string;
  description: string;
  amountDollars: string;
  dueDaysOffset: string;
}

export function ProposalForm({
  projectId,
  suggestedBudgetDollars,
  suggestedDurationDays,
}: {
  projectId: string;
  suggestedBudgetDollars: number;
  suggestedDurationDays: number;
}) {
  const [coverLetter, setCoverLetter] = useState("");
  const [proposedPriceDollars, setProposedPriceDollars] = useState(
    String(suggestedBudgetDollars)
  );
  const [estimatedDurationDays, setEstimatedDurationDays] = useState(
    String(suggestedDurationDays)
  );
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    {
      id: "m-1",
      title: "Milestone 1 — Discovery & Initial Delivery",
      description:
        "Complete foundational architecture, setup, and initial reviewable deliverable.",
      amountDollars: String(suggestedBudgetDollars),
      dueDaysOffset: String(Math.max(1, Math.round(suggestedDurationDays / 2))),
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const proposedPriceCents = Math.round(
    (Number(proposedPriceDollars) || 0) * 100
  );
  const milestonesTotalCents = milestones.reduce(
    (acc, m) => acc + Math.round((Number(m.amountDollars) || 0) * 100),
    0
  );
  const sumMatches =
    proposedPriceCents > 0 && proposedPriceCents === milestonesTotalCents;

  function addMilestone() {
    if (milestones.length >= 12) return;
    setMilestones((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}-${prev.length + 1}`,
        title: `Milestone ${prev.length + 1}`,
        description: "",
        amountDollars: "",
        dueDaysOffset: "",
      },
    ]);
  }

  function removeMilestone(index: number) {
    if (milestones.length <= 1) return;
    setMilestones((prev) => prev.filter((_, i) => i !== index));
  }

  function updateMilestone(
    index: number,
    patch: Partial<MilestoneDraft>
  ) {
    setMilestones((prev) =>
      prev.map((m, i) => (i === index ? { ...m, ...patch } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      const result = await submitProposalAction({
        projectId,
        coverLetter,
        proposedPriceCents: proposedPriceDollars,
        estimatedDurationDays,
        milestones: milestones.map((m) => ({
          title: m.title,
          description: m.description,
          amountCents: m.amountDollars,
          dueDaysOffset: m.dueDaysOffset || null,
        })),
      });

      if (result && !result.success) {
        setFormError(result.error.message);
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        toast.error(result.error.message);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) {
        throw err;
      }
      setFormError("Unable to submit proposal.");
      toast.error("Unable to submit proposal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger"
        >
          {formError}
        </div>
      ) : null}

      <Card className="border-charcoal/20">
        <CardHeader>
          <CardTitle>Proposal Terms & Cover Letter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Total proposed price (USD)"
              name="proposedPriceDollars"
              type="number"
              min="1"
              step="1"
              required
              value={proposedPriceDollars}
              onChange={(e) => setProposedPriceDollars(e.target.value)}
              error={fieldErrors.proposedPriceCents?.[0]}
            />

            <Input
              label="Estimated duration (days)"
              name="estimatedDurationDays"
              type="number"
              min="1"
              max="730"
              required
              value={estimatedDurationDays}
              onChange={(e) => setEstimatedDurationDays(e.target.value)}
              error={fieldErrors.estimatedDurationDays?.[0]}
            />
          </div>

          <Textarea
            label="Cover letter"
            name="coverLetter"
            required
            rows={6}
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            hint="Explain your technical approach, relevant experience, and how you will deliver each milestone (minimum 30 characters)."
            placeholder="Outline your plan for delivering this project cleanly..."
            error={fieldErrors.coverLetter?.[0]}
          />
        </CardContent>
      </Card>

      <Card className="border-charcoal/20">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Proposed Milestone Breakdown</CardTitle>
            <p className="mt-1 text-xs text-muted">
              Milestone amounts must add up to your total proposed price.
            </p>
          </div>
          <Badge variant={sumMatches ? "success" : "warning"} className="font-mono">
            {formatCents(milestonesTotalCents)} / {formatCents(proposedPriceCents)}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {fieldErrors.milestones?.[0] ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {fieldErrors.milestones[0]}
            </p>
          ) : null}

          {milestones.map((ms, idx) => (
            <div
              key={ms.id}
              className="space-y-4 rounded-xl border border-charcoal/15 bg-paper p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-tomato-ink uppercase">
                  Milestone #{idx + 1}
                </span>
                {milestones.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeMilestone(idx)}
                    aria-label={`Remove milestone ${idx + 1}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                ) : null}
              </div>

              <Input
                label="Milestone title"
                required
                value={ms.title}
                onChange={(e) => updateMilestone(idx, { title: e.target.value })}
                placeholder="e.g., Core API & Schema Implementation"
              />

              <Textarea
                label="Deliverable description"
                required
                rows={2}
                value={ms.description}
                onChange={(e) =>
                  updateMilestone(idx, { description: e.target.value })
                }
                placeholder="Describe what will be delivered and verified in this milestone..."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Amount (USD)"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={ms.amountDollars}
                  onChange={(e) =>
                    updateMilestone(idx, { amountDollars: e.target.value })
                  }
                />

                <Input
                  label="Target day offset (optional)"
                  type="number"
                  min="1"
                  max="730"
                  value={ms.dueDaysOffset}
                  onChange={(e) =>
                    updateMilestone(idx, { dueDaysOffset: e.target.value })
                  }
                  placeholder="e.g., 7"
                />
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={milestones.length >= 12}
              onClick={addMilestone}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Milestone</span>
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
            >
              {submitting ? "Submitting proposal..." : "Submit Proposal"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
