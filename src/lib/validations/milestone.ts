import { z } from "zod";

const dollarsToCents = z
  .union([z.number(), z.string()])
  .transform((val) => {
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? Math.round(num * 100) : NaN;
  })
  .refine(
    (val) => Number.isInteger(val) && val >= 100 && val <= 10_000_000_00,
    { error: "Agreed amount must be at least $1." }
  );

const baseMilestoneFields = {
  title: z
    .string()
    .trim()
    .min(3, "Milestone title must be at least 3 characters.")
    .max(120, "Milestone title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Milestone description must be at least 10 characters.")
    .max(1500, "Milestone description must be 1500 characters or fewer."),
  agreedAmountCents: dollarsToCents,
  deadline: z
    .string()
    .trim()
    .min(1, "Deadline is required.")
    .transform((val) => new Date(val))
    .refine((d) => !Number.isNaN(d.getTime()), {
      error: "Enter a valid deadline date.",
    }),
  dependsOnMilestoneId: z
    .union([z.uuid(), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v && v.length > 0 ? v : null)),
};

export const createMilestoneSchema = z.object({
  projectId: z.uuid({ error: "Invalid project identifier." }),
  ...baseMilestoneFields,
});

export const updateMilestoneSchema = z.object({
  milestoneId: z.uuid({ error: "Invalid milestone identifier." }),
  ...baseMilestoneFields,
});

export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;

/**
 * Pure helper evaluating whether a milestone is unlocked and ready for deliverable submission.
 */
export function evaluateMilestoneReadiness(
  milestone: {
    id: string;
    status: "pending" | "submitted" | "approved" | "rejected";
    dependsOnMilestoneId: string | null;
  },
  allMilestones: Array<{
    id: string;
    sequenceNumber: number;
    title: string;
    status: "pending" | "submitted" | "approved" | "rejected";
  }>
): {
  isBlockedByDependency: boolean;
  blockingMilestone: { sequenceNumber: number; title: string } | null;
  canFreelancerSubmit: boolean;
} {
  const predecessor = milestone.dependsOnMilestoneId
    ? allMilestones.find((m) => m.id === milestone.dependsOnMilestoneId) ??
      null
    : null;

  const isBlockedByDependency = Boolean(
    predecessor && predecessor.status !== "approved"
  );
  const canFreelancerSubmit =
    !isBlockedByDependency &&
    (milestone.status === "pending" || milestone.status === "rejected");

  return {
    isBlockedByDependency,
    blockingMilestone:
      isBlockedByDependency && predecessor
        ? {
            sequenceNumber: predecessor.sequenceNumber,
            title: predecessor.title,
          }
        : null,
    canFreelancerSubmit,
  };
}
