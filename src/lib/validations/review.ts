import { z } from "zod";

export const submitProjectReviewSchema = z.object({
  projectId: z.uuid({ error: "Invalid project identifier." }),
  rating: z
    .number()
    .int()
    .min(1, "Please select a rating from 1 to 5 stars.")
    .max(5, "Rating cannot exceed 5 stars."),
  comment: z
    .string()
    .trim()
    .min(10, "Review comment must be at least 10 characters.")
    .max(2000, "Review comment must be 2000 characters or fewer."),
});

export type SubmitProjectReviewInput = z.infer<
  typeof submitProjectReviewSchema
>;
