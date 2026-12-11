"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { submitProjectReviewAction } from "@/server/actions/reviews";

export function ProjectReviewForm({
  projectId,
  freelancerName,
}: {
  projectId: string;
  freelancerName: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await submitProjectReviewAction({
        projectId,
        rating,
        comment,
      });

      if (!res.success) {
        const msg = res.error.fieldErrors?.comment?.[0] ?? res.error.message;
        setError(msg);
        toast.error(res.error.message);
        return;
      }

      toast.success(`Thank you! Your review for ${freelancerName} is published.`);
      router.refresh();
    });
  }

  return (
    <Card className="border-tomato/35 bg-tomato-tint/30 p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-near-black">
          Rate & Review {freelancerName}
        </h2>
        <p className="text-xs text-muted">
          All milestones are approved! Share a public review reflecting delivery
          quality and collaboration.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-near-black">
            Overall Rating
          </legend>
          <div className="flex flex-wrap items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => {
              const selected = value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={`Rate ${value} out of 5 stars`}
                  aria-pressed={rating === value}
                  onClick={() => setRating(value)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                    rating === value
                      ? "border-tomato bg-tomato text-near-black"
                      : "border-charcoal/20 bg-warm-white text-charcoal hover:border-charcoal/40"
                  )}
                >
                  <Star
                    className={cn(
                      "h-4 w-4",
                      selected ? "fill-current" : "text-muted"
                    )}
                    aria-hidden="true"
                  />
                  <span>{value}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Textarea
          label="Written Review"
          required
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Highlight communication, code/design quality, and adherence to milestone deadlines..."
          hint="Minimum 10 characters."
          error={error ?? undefined}
        />

        <div className="flex justify-end">
          <Button type="submit" variant="primary" isLoading={isPending}>
            Publish Freelancer Review
          </Button>
        </div>
      </form>
    </Card>
  );
}
