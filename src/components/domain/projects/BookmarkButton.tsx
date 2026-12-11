"use client";

import { Bookmark } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { toggleBookmarkAction } from "@/server/actions/bookmarks";

export function BookmarkButton({
  projectId,
  initialBookmarked,
  size = "sm",
}: {
  projectId: string;
  initialBookmarked: boolean;
  size?: "sm" | "md";
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, setPending] = useState(false);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;

    const prev = bookmarked;
    setBookmarked(!prev);
    setPending(true);

    try {
      const result = await toggleBookmarkAction(projectId);
      if (!result.success) {
        setBookmarked(prev);
        toast.error(result.error.message);
        return;
      }
      setBookmarked(result.data.bookmarked);
      toast.success(
        result.data.bookmarked
          ? "Project saved to bookmarks."
          : "Project removed from bookmarks."
      );
    } catch {
      setBookmarked(prev);
      toast.error("Unable to update bookmark.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={pending}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? "Remove project bookmark" : "Save project"}
      className={cn(
        "inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50",
        size === "sm" ? "h-9 w-9" : "h-10 px-3 gap-1.5 text-sm font-medium",
        bookmarked
          ? "border-tomato bg-tomato-tint text-tomato-ink"
          : "border-charcoal/20 bg-warm-white text-charcoal hover:bg-paper"
      )}
    >
      <Bookmark
        className={cn("h-4 w-4", bookmarked && "fill-current")}
        aria-hidden="true"
      />
      {size === "md" ? (
        <span>{bookmarked ? "Saved" : "Save"}</span>
      ) : null}
    </button>
  );
}
