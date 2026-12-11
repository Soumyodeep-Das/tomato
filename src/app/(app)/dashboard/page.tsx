import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireOnboardedPage } from "@/server/auth";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardRedirect() {
  const { profile } = await requireOnboardedPage();

  if (profile.role === "client") {
    return redirect("/client/dashboard");
  }

  return redirect("/freelancer/dashboard");
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      }
    >
      <DashboardRedirect />
    </Suspense>
  );
}
