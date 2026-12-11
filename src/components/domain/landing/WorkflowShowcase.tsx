"use client";

import {
  CheckCircle2,
  Clock,
  FileCheck2,
  GitCommitHorizontal,
  Lock,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { cn } from "@/lib/cn";

interface WorkflowStage {
  step: string;
  title: string;
  actor: "Client" | "Freelancer" | "System";
  summary: string;
  rule: string;
  stateTransition: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: "01",
    title: "Publish Scoped Project",
    actor: "Client",
    summary:
      "Clients define category, required skills, budget range, deadline, and optional specification files.",
    rule: "Server validates budget_min <= budget_max and locks role-based ownership to the publishing client.",
    stateTransition: "draft -> open",
  },
  {
    step: "02",
    title: "Submit Structured Proposal",
    actor: "Freelancer",
    summary:
      "Freelancers propose pricing, timeline, cover letter, and an itemized milestone breakdown matching total price.",
    rule: "Database partial unique index blocks duplicate active proposals from the same freelancer on a project.",
    stateTransition: "proposal -> pending",
  },
  {
    step: "03",
    title: "Atomic Proposal Acceptance",
    actor: "Client",
    summary:
      "Selecting one proposal atomically assigns the freelancer, rejects competing proposals, and generates ordered milestones.",
    rule: "Executed inside a PostgreSQL transaction with row-level FOR UPDATE locks to prevent dual acceptance.",
    stateTransition: "open -> in_progress",
  },
  {
    step: "04",
    title: "Dependency-Gated Deliverables",
    actor: "Freelancer",
    summary:
      "Freelancers submit versioned deliverables (v1, v2...) only after any required predecessor milestone is approved.",
    rule: "Rejected submissions keep full v1 history and feedback intact while allowing v2 revision uploads.",
    stateTransition: "pending -> submitted -> rejected | approved",
  },
  {
    step: "05",
    title: "Approval & Simulated Payout",
    actor: "System",
    summary:
      "Client approval marks the milestone approved, logs a clearly labeled simulated payout, and completes the project once all milestones pass.",
    rule: "Unique constraint on simulated_payments.milestone_id guarantees 1:1 simulated record generation.",
    stateTransition: "milestone: approved · payment: released_simulated",
  },
];

export function WorkflowShowcase() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);

  const activeStage = WORKFLOW_STAGES[selectedIndex];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="flex flex-col gap-3 lg:col-span-5">
        {WORKFLOW_STAGES.map((stage, index) => {
          const isActive = index === selectedIndex;
          return (
            <button
              key={stage.step}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-pressed={isActive}
              className={cn(
                "flex items-start gap-4 rounded-xl border p-4 text-left transition-colors cursor-pointer",
                isActive
                  ? "border-near-black bg-near-black text-warm-white"
                  : "border-charcoal/15 bg-warm-white text-near-black hover:bg-paper"
              )}
            >
              <span
                className={cn(
                  "font-mono text-xs font-bold tracking-wider pt-0.5",
                  isActive ? "text-tomato" : "text-tomato-ink"
                )}
              >
                {stage.step}
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{stage.title}</span>
                  <span
                    className={cn(
                      "rounded px-2 py-0.5 text-[11px] font-medium",
                      isActive
                        ? "bg-warm-white/15 text-warm-white"
                        : "bg-paper text-charcoal"
                    )}
                  >
                    {stage.actor}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-charcoal/15 bg-paper p-6 sm:p-8 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="tomato" className="font-mono">
              Stage {activeStage.step} · {activeStage.actor}
            </Badge>
            <span className="font-mono text-xs text-muted">
              {activeStage.stateTransition}
            </span>
          </div>

          <h3 className="mt-5 text-2xl font-semibold tracking-tight text-near-black">
            {activeStage.title}
          </h3>
          <p className="mt-3 text-base leading-relaxed text-charcoal">
            {activeStage.summary}
          </p>

          <div className="mt-6 rounded-xl border border-charcoal/15 bg-warm-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-near-black uppercase">
              <Lock className="h-3.5 w-3.5 text-tomato-ink" aria-hidden="true" />
              <span>Server-Enforced Rule</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
              {activeStage.rule}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-charcoal/12 pt-5">
          <div className="flex items-center gap-2 text-xs text-muted">
            <GitCommitHorizontal className="h-4 w-4 text-charcoal" aria-hidden="true" />
            <span>Every transition writes to project_activity_logs</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevisionDialogOpen(true)}
          >
            Inspect Revision History Flow
          </Button>
        </div>
      </div>

      <Dialog
        open={revisionDialogOpen}
        onClose={() => setRevisionDialogOpen(false)}
        title="Preserved Deliverable Revision History"
        description="How TOMATO handles rejections and resubmissions without losing prior decisions."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-danger/25 bg-danger-tint p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-near-black">
                <RotateCcw className="h-4 w-4 text-danger" aria-hidden="true" />
                Deliverable v1 — Rejected
              </span>
              <Badge variant="danger">Immutable Record</Badge>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal">
              Client feedback: &ldquo;Token contrast on secondary buttons is below
              WCAG AA; please adjust and re-export CSS variables.&rdquo;
            </p>
          </div>

          <div className="rounded-lg border border-success/25 bg-success-tint p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-near-black">
                <FileCheck2 className="h-4 w-4 text-success" aria-hidden="true" />
                Deliverable v2 — Approved
              </span>
              <SimulatedBadge label="SIM-2026-0194 Released" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal">
              Freelancer submitted v2 addressing feedback. Client approval
              updates the milestone to approved and unlocks the next milestone.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              Next dependent milestone unlocked
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Audit trail preserved
            </span>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
