import { CheckCircle2, CircleAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { ProfileCompletionResult } from "@/lib/validations/profile";

export function ProfileCompletionCard({
  completion,
}: {
  completion: ProfileCompletionResult;
}) {
  const isComplete = completion.percentage === 100;

  return (
    <Card className="border-charcoal/15 bg-paper">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Profile Completion</CardTitle>
          <Badge variant={isComplete ? "success" : "tomato"} className="font-mono">
            {completion.percentage}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          role="progressbar"
          aria-valuenow={completion.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completion percentage"
          className="h-2 w-full overflow-hidden rounded-full bg-stone"
        >
          <div
            className={
              isComplete
                ? "h-full bg-success transition-all"
                : "h-full bg-tomato transition-all"
            }
            style={{ width: `${completion.percentage}%` }}
          />
        </div>

        {isComplete ? (
          <p className="flex items-center gap-2 text-xs font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Your profile is 100% complete.</span>
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-charcoal">
              <CircleAlert className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              <span>
                Add {completion.missingItems.length} item
                {completion.missingItems.length === 1 ? "" : "s"} to complete
                your profile:
              </span>
            </p>
            <p className="text-xs text-muted">
              {completion.missingItems.join(" · ")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
