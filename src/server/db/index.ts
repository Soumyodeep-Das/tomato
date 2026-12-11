import "server-only";

import { Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import {
  drizzle,
  type NeonDatabase,
} from "drizzle-orm/neon-serverless";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

export type AppSchema = typeof schema;
export type Database = NeonDatabase<AppSchema>;

const globalForDb = globalThis as unknown as {
  __tomatoPool?: Pool;
  __tomatoDb?: Database;
};

/**
 * Returns the singleton Neon Serverless Pool + Drizzle client.
 * Uses WebSockets so interactive ACID transactions (`db.transaction`) work cleanly.
 */
export function getDb(): Database {
  if (globalForDb.__tomatoDb) {
    return globalForDb.__tomatoDb;
  }

  const { DATABASE_URL } = getServerEnv();
  const pool =
    globalForDb.__tomatoPool ??
    new Pool({
      connectionString: DATABASE_URL,
      max: 5,
    });

  const db = drizzle({ client: pool, schema });

  globalForDb.__tomatoPool = pool;
  globalForDb.__tomatoDb = db;

  return db;
}

/**
 * Runs a lightweight SELECT 1 probe against Neon PostgreSQL.
 */
export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  error?: string;
}> {
  const startedAt = Date.now();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1 AS ok`);
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : "Database connection failed",
    };
  }
}
