import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Card className="max-w-md border-charcoal/20 text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-paper text-charcoal">
            <FileQuestion className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>Resource not found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-charcoal">
            The project, milestone, or page you requested could not be found.
          </p>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Return to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
