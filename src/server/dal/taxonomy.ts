import "server-only";

import { asc } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import { categories, skills } from "@/server/db/schema";

export const getAllCategories = cache(async () => {
  const db = getDb();
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      sortOrder: categories.sortOrder,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
});

export const getAllSkills = cache(async () => {
  const db = getDb();
  return db
    .select({
      id: skills.id,
      slug: skills.slug,
      name: skills.name,
    })
    .from(skills)
    .orderBy(asc(skills.name));
});
