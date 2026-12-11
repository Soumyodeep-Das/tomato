import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { SimulatedPaymentsTable } from "@/components/domain/payments/SimulatedPaymentsTable";
import { requireOnboardedPage } from "@/server/auth";
import { getRoleSimulatedPayments } from "@/server/dal/payments";

export const metadata: Metadata = {
  title: "Simulated Earnings Ledger",
};

export default function FreelancerPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <FreelancerPaymentsBody />
    </Suspense>
  );
}

async function FreelancerPaymentsBody() {
  const ctx = await requireOnboardedPage("freelancer");
  const ledger = await getRoleSimulatedPayments(ctx.profile.id, "freelancer");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-near-black">
          Simulated Earnings Ledger
        </h1>
        <p className="mt-1 text-sm text-muted">
          Academic record of simulated milestone payouts approved by clients.
        </p>
      </div>

      <SimulatedPaymentsTable
        records={ledger.records}
        totalReleasedCents={ledger.totalReleasedCents}
        role="freelancer"
      />
    </div>
  );
}
