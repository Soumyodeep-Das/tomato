import { z } from "zod";

const dollarsToCents = z
  .union([z.number(), z.string()])
  .transform((val) => {
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? Math.round(num * 100) : NaN;
  })
  .refine(
    (val) => Number.isInteger(val) && val >= 100 && val <= 10_000_000_00,
    { error: "Amount must be at least $1." }
  );

const optionalPositiveDays = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === "" || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? Math.round(n) : NaN;
  })
  .refine(
    (val) => val === null || (Number.isInteger(val) && val >= 1 && val <= 730),
    { error: "Due days offset must be between 1 and 730." }
  );

export const proposalMilestoneItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Milestone title must be at least 3 characters.")
    .max(120, "Milestone title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Milestone description must be at least 10 characters.")
    .max(1000, "Milestone description must be 1000 characters or fewer."),
  amountCents: dollarsToCents,
  dueDaysOffset: optionalPositiveDays,
});

export const submitProposalSchema = z
  .object({
    projectId: z.uuid({ error: "Invalid project identifier." }),
    coverLetter: z
      .string()
      .trim()
      .min(30, "Cover letter must be at least 30 characters.")
      .max(4000, "Cover letter must be 4000 characters or fewer."),
    proposedPriceCents: dollarsToCents,
    estimatedDurationDays: z.coerce
      .number()
      .int("Duration must be a whole number of days.")
      .min(1, "Estimated duration must be at least 1 day.")
      .max(730, "Estimated duration cannot exceed 730 days."),
    milestones: z
      .array(proposalMilestoneItemSchema)
      .min(1, "Include at least 1 proposed milestone.")
      .max(12, "Maximum 12 milestones allowed."),
  })
  .refine(
    (data) => {
      const sum = data.milestones.reduce((acc, m) => acc + m.amountCents, 0);
      return sum === data.proposedPriceCents;
    },
    {
      path: ["milestones"],
      error:
        "The sum of proposed milestone amounts must equal your total proposed price.",
    }
  );

export type SubmitProposalInput = z.infer<typeof submitProposalSchema>;
