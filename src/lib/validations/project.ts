import { z } from "zod";

export const attachmentMetaSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  storagePath: z.string().trim().min(1).max(400),
  mimeType: z.string().trim().min(1).max(120),
  fileSizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
});

const dollarsToCents = z
  .union([z.number(), z.string()])
  .transform((val) => {
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) ? Math.round(num * 100) : NaN;
  })
  .refine(
    (val) => Number.isInteger(val) && val >= 100 && val <= 10_000_000_00,
    { error: "Budget must be at least $1." }
  );

export const projectInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Project title must be at least 5 characters.")
      .max(140, "Project title must be 140 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(30, "Project description must be at least 30 characters.")
      .max(5000, "Project description must be 5000 characters or fewer."),
    categoryId: z.uuid({ error: "Select a valid project category." }),
    skillIds: z
      .array(z.uuid({ error: "Invalid skill selection." }))
      .min(1, "Select at least one required skill.")
      .max(15, "Select up to 15 skills."),
    budgetType: z.enum(["fixed", "hourly"]),
    budgetMinCents: dollarsToCents,
    budgetMaxCents: dollarsToCents,
    deadline: z
      .string()
      .trim()
      .min(1, "Target deadline is required.")
      .transform((val) => new Date(val))
      .refine((d) => !Number.isNaN(d.getTime()), {
        error: "Enter a valid deadline date.",
      })
      .refine((d) => d.getTime() > Date.now() - 86_400_000, {
        error: "Deadline cannot be in the past.",
      }),
    expectedDurationDays: z.coerce
      .number()
      .int("Duration must be a whole number of days.")
      .min(1, "Expected duration must be at least 1 day.")
      .max(730, "Expected duration cannot exceed 730 days."),
    intent: z.enum(["draft", "open"]).default("open"),
    attachments: z.array(attachmentMetaSchema).max(5).default([]),
  })
  .refine((data) => data.budgetMaxCents >= data.budgetMinCents, {
    path: ["budgetMaxCents"],
    error: "Maximum budget must be greater than or equal to minimum budget.",
  });

export type ProjectFormInput = z.infer<typeof projectInputSchema>;
export type AttachmentMetaInput = z.infer<typeof attachmentMetaSchema>;

export const projectDiscoveryFilterSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  skill: z.string().trim().max(80).optional().default(""),
  budgetType: z
    .enum(["all", "fixed", "hourly"])
    .optional()
    .default("all"),
  minBudget: z
    .string()
    .optional()
    .transform((v) => {
      if (!v) return undefined;
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
    }),
  maxBudget: z
    .string()
    .optional()
    .transform((v) => {
      if (!v) return undefined;
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
    }),
  status: z
    .enum(["open", "in_progress", "completed", "all"])
    .optional()
    .default("open"),
  sort: z
    .enum(["newest", "budget_desc", "budget_asc", "deadline_asc"])
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
});

export type ProjectDiscoveryFilters = z.infer<
  typeof projectDiscoveryFilterSchema
>;
