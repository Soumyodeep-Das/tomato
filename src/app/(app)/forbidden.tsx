import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function AppForbidden() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Card className="max-w-md border-danger/25 text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-danger-tint text-danger">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>Access restricted</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            You do not have permission to view or modify this workspace
            resource.
          </p>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Return to your dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
