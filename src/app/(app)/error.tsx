"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[AppSegmentError]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Card className="max-w-md border-danger/25">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-danger-tint text-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>Something went wrong</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            We encountered an unexpected error while loading your workspace.
            Your data remains intact.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" size="md" onClick={reset}>
              Try again
            </Button>
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Return to dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
