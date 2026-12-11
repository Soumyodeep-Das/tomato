import Link from "next/link";
import { Info, ReceiptText } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { formatCents, formatDate } from "@/lib/format";

export interface SimulatedPaymentRow {
  id: string;
  referenceCode: string;
  projectId: string;
  projectTitle: string;
  milestoneId: string;
  milestoneTitle: string;
  milestoneSequence: number;
  amountCents: number;
  currency: string;
  status: string;
  isSimulated: boolean;
  createdAt: Date;
  completedAt: Date | null;
}

const STATUS_META: Record<
  string,
  { label: string; variant: "success" | "warning" | "neutral" }
> = {
  released_simulated: { label: "Released (Simulated)", variant: "success" },
  pending: { label: "Pending (Simulated)", variant: "warning" },
  cancelled: { label: "Cancelled (Simulated)", variant: "neutral" },
};

export function SimulatedPaymentsTable({
  records,
  totalReleasedCents,
  role,
}: {
  records: SimulatedPaymentRow[];
  totalReleasedCents: number;
  role: "client" | "freelancer";
}) {
  return (
    <div className="space-y-6">
      {/* Mandatory Academic Simulation Disclaimer Banner */}
      <Card className="border-warning/35 bg-warning-tint/45 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-near-black">
                  Academic Payment Simulation Notice
                </h2>
                <SimulatedBadge />
              </div>
              <p className="text-xs leading-relaxed text-charcoal">
                Every ledger entry on TOMATO is a deterministic database record
                generated upon client milestone approval. No real escrow,
                banking API, or actual currency transfer occurs.
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted">
              {role === "client"
                ? "Simulated Budget Released"
                : "Simulated Earnings Recorded"}
            </p>
            <p className="font-mono text-2xl font-bold text-near-black">
              {formatCents(totalReleasedCents)}
            </p>
          </div>
        </div>
      </Card>

      {records.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" aria-hidden="true" />}
          title="No simulated payment records yet"
          description="Simulated ledger records appear automatically whenever a milestone deliverable is approved."
        />
      ) : (
        <Card className="overflow-hidden border-charcoal/15">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-charcoal/12 bg-paper text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Reference
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Project & Milestone
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Recorded
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Amount (Sim.)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10 bg-warm-white">
                {records.map((rec) => {
                  const statusMeta = STATUS_META[rec.status] ?? {
                    label: rec.status,
                    variant: "neutral" as const,
                  };
                  return (
                    <tr key={rec.id} className="hover:bg-paper/60">
                      <td className="px-4 py-3.5 align-top">
                        <span className="font-mono text-xs font-semibold text-near-black">
                          {rec.referenceCode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <Link
                          href={`/projects/${rec.projectId}/history`}
                          className="font-medium text-near-black hover:text-tomato-ink hover:underline"
                        >
                          {rec.projectTitle}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted">
                          M{rec.milestoneSequence}: {rec.milestoneTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-xs text-muted">
                        {formatDate(rec.completedAt ?? rec.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right align-top font-mono text-sm font-bold text-near-black">
                        {formatCents(rec.amountCents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
