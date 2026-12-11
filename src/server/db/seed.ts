import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { SEED_CATEGORIES, SEED_SKILLS } from "./seed-data";
import { categories, skills } from "./schema/taxonomy";

if (existsSync(".env.local") && !process.env.DATABASE_URL) {
  process.loadEnvFile(".env.local");
}

async function seedTaxonomy() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run taxonomy seed.");
  }

  const sql = neon(databaseUrl);
  const db = drizzle({ client: sql });

  await db
    .insert(categories)
    .values(SEED_CATEGORIES)
    .onConflictDoNothing({ target: categories.slug });

  await db
    .insert(skills)
    .values(SEED_SKILLS)
    .onConflictDoNothing({ target: skills.slug });

  console.log(
    `Seeded ${SEED_CATEGORIES.length} categories and ${SEED_SKILLS.length} skills (idempotent).`
  );
}

seedTaxonomy().catch((error) => {
  console.error("Failed to seed taxonomy:", error);
  process.exit(1);
});
