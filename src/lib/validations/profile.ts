import { z } from "zod";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === "" ? undefined : val))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { error: "Must be a valid http:// or https:// URL." }
  );

const optionalPositiveCents = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === "" || val === null || val === undefined) return null;
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? Math.round(num * 100) : NaN;
  })
  .refine((val) => val === null || (Number.isInteger(val) && val > 0 && val <= 100_000_00), {
    error: "Rate must be a positive dollar amount up to $100,000.",
  });

export const freelancerProfileFieldsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  headline: z
    .string()
    .trim()
    .min(5, "Headline must be at least 5 characters.")
    .max(120, "Headline must be 120 characters or fewer."),
  bio: z
    .string()
    .trim()
    .min(20, "Biography must be at least 20 characters.")
    .max(2000, "Biography must be 2000 characters or fewer."),
  experienceLevel: z.enum(["entry", "intermediate", "expert"]),
  skillIds: z
    .array(z.uuid({ error: "Invalid skill selection." }))
    .min(1, "Select at least one skill.")
    .max(15, "Select up to 15 skills."),
  hourlyRateCents: optionalPositiveCents,
  projectRateCents: optionalPositiveCents,
  portfolioUrl: optionalHttpUrl,
  availabilityStatus: z
    .enum(["available", "busy", "unavailable"])
    .default("available"),
  avatarPath: z.string().trim().max(300).nullable().optional(),
});

export const clientProfileFieldsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  companyName: z
    .string()
    .trim()
    .max(120, "Company name must be 120 characters or fewer.")
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  description: z
    .string()
    .trim()
    .min(15, "Description must be at least 15 characters.")
    .max(2000, "Description must be 2000 characters or fewer."),
  websiteUrl: optionalHttpUrl,
  avatarPath: z.string().trim().max(300).nullable().optional(),
});

export const onboardingSubmissionSchema = z.discriminatedUnion("role", [
  freelancerProfileFieldsSchema.extend({
    role: z.literal("freelancer"),
  }),
  clientProfileFieldsSchema.extend({
    role: z.literal("client"),
  }),
]);

export const availabilityUpdateSchema = z.object({
  availabilityStatus: z.enum(["available", "busy", "unavailable"]),
});

export type FreelancerProfileInput = z.infer<
  typeof freelancerProfileFieldsSchema
>;
export type ClientProfileInput = z.infer<typeof clientProfileFieldsSchema>;
export type OnboardingSubmissionInput = z.infer<
  typeof onboardingSubmissionSchema
>;

export interface ProfileCompletionResult {
  percentage: number;
  completedCount: number;
  totalCount: number;
  missingItems: string[];
}

/**
 * Pure deterministic profile completion indicator shared by client/server UI.
 */
export function calculateFreelancerProfileCompletion(input: {
  fullName?: string | null;
  avatarPath?: string | null;
  headline?: string | null;
  bio?: string | null;
  portfolioUrl?: string | null;
  hourlyRateCents?: number | null;
  projectRateCents?: number | null;
  skillCount: number;
}): ProfileCompletionResult {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: "Full name", ok: Boolean(input.fullName?.trim()) },
    { label: "Professional headline", ok: Boolean(input.headline?.trim()) },
    { label: "Biography", ok: Boolean(input.bio?.trim()) },
    { label: "At least one skill", ok: input.skillCount > 0 },
    {
      label: "Hourly or project rate",
      ok: Boolean(input.hourlyRateCents || input.projectRateCents),
    },
    { label: "Portfolio URL", ok: Boolean(input.portfolioUrl?.trim()) },
    { label: "Profile photo", ok: Boolean(input.avatarPath?.trim()) },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);

  return { percentage, completedCount, totalCount, missingItems };
}

export function calculateClientProfileCompletion(input: {
  fullName?: string | null;
  avatarPath?: string | null;
  companyName?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
}): ProfileCompletionResult {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: "Full name", ok: Boolean(input.fullName?.trim()) },
    { label: "Professional description", ok: Boolean(input.description?.trim()) },
    { label: "Company or organization", ok: Boolean(input.companyName?.trim()) },
    { label: "Website URL", ok: Boolean(input.websiteUrl?.trim()) },
    { label: "Profile photo", ok: Boolean(input.avatarPath?.trim()) },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);

  return { percentage, completedCount, totalCount, missingItems };
}
