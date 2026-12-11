import { z } from "zod";
import { attachmentMetaSchema } from "@/lib/validations/project";

export const externalLinkSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Link label must be at least 2 characters.")
    .max(80, "Link label must be 80 characters or fewer."),
  url: z
    .string()
    .trim()
    .refine(
      (val) => {
        try {
          const u = new URL(val);
          return u.protocol === "http:" || u.protocol === "https:";
        } catch {
          return false;
        }
      },
      { error: "External link must be a valid http:// or https:// URL." }
    ),
});

export const submitDeliverableSchema = z.object({
  milestoneId: z.uuid({ error: "Invalid milestone identifier." }),
  description: z
    .string()
    .trim()
    .min(20, "Deliverable summary must be at least 20 characters.")
    .max(4000, "Deliverable summary must be 4000 characters or fewer."),
  submissionNotes: z
    .string()
    .trim()
    .max(2000, "Submission notes must be 2000 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  externalLinks: z.array(externalLinkSchema).max(5).default([]),
  attachments: z.array(attachmentMetaSchema).max(5).default([]),
});

export const reviewDeliverableSchema = z
  .object({
    deliverableId: z.uuid({ error: "Invalid deliverable identifier." }),
    decision: z.enum(["approved", "rejected"]),
    feedback: z
      .string()
      .trim()
      .max(2000, "Feedback must be 2000 characters or fewer.")
      .default(""),
  })
  .refine(
    (data) =>
      data.decision === "approved" || data.feedback.trim().length >= 10,
    {
      path: ["feedback"],
      error:
        "Please provide at least 10 characters of actionable feedback when rejecting a deliverable.",
    }
  );

export type SubmitDeliverableInput = z.infer<typeof submitDeliverableSchema>;
export type ReviewDeliverableInput = z.infer<typeof reviewDeliverableSchema>;
