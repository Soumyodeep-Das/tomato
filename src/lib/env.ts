import { z } from "zod";

/**
 * Public environment variables safe for exposure in Next.js client bundles.
 */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({
    error: "NEXT_PUBLIC_SUPABASE_URL must be a valid URL.",
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required."),
  NEXT_PUBLIC_APP_URL: z
    .url({ error: "NEXT_PUBLIC_APP_URL must be a valid URL." })
    .default("http://localhost:3000"),
});

/**
 * Server-only environment variables; never import or call from Client Components.
 */
export const serverEnvSchema = publicEnvSchema.extend({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required.")
    .refine(
      (val) =>
        val.startsWith("postgres://") || val.startsWith("postgresql://"),
      "DATABASE_URL must be a PostgreSQL connection string."
    ),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is required."),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatEnvIssues(issues: z.core.$ZodIssue[]): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
}

/**
 * Validates an arbitrary public environment dictionary against publicEnvSchema.
 */
export function parsePublicEnv(
  input: Record<string, string | undefined>
): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: input.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      input.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_APP_URL: input.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid public environment configuration: ${formatEnvIssues(parsed.error.issues)}`
    );
  }

  return parsed.data;
}

/**
 * Validates an arbitrary server environment dictionary against serverEnvSchema.
 */
export function parseServerEnv(
  input: Record<string, string | undefined>
): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: input.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      input.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_APP_URL: input.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    DATABASE_URL: input.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: input.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${formatEnvIssues(parsed.error.issues)}`
    );
  }

  return parsed.data;
}

/**
 * Returns validated public environment variables from process.env.
 */
export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
}

/**
 * Returns validated server environment variables from process.env.
 * Throws immediately if called from a browser context.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() cannot be called in a browser context.");
  }

  return parseServerEnv(process.env);
}
