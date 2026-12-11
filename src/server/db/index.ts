import "server-only";

import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { neon, Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import {
  drizzle as drizzleServerless,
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

if (typeof setDefaultAutoSelectFamilyAttemptTimeout === "function") {
  setDefaultAutoSelectFamilyAttemptTimeout(3000);
}

function shouldUseHttpTransport(): boolean {
  if (process.env.NEON_TRANSPORT === "http") {
    return true;
  }
  if (process.env.NEON_TRANSPORT === "ws") {
    return false;
  }
  // Outbound HTTP-only proxies (e.g. local sandboxes / corporate firewalls)
  // commonly reject WebSocket upgrades; use Neon's HTTPS SQL endpoint there.
  return Boolean(
    process.env.HTTPS_PROXY ||
      process.env.HTTP_PROXY ||
      process.env.https_proxy ||
      process.env.http_proxy
  );
}

function normalizeDbErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (typeof err === "object" && err !== null && "type" in err) {
    return `Database connection error (${String((err as { type?: unknown }).type)})`;
  }
  return "Database connection failed";
}

/**
 * Returns the singleton Drizzle client backed by Neon Serverless PostgreSQL.
 * Uses WebSockets (`Pool` + `neon-serverless`) by default for full ACID
 * transactions, and automatically falls back to `neon-http` when an outbound
 * HTTP proxy environment blocks WebSocket upgrades.
 */
export function getDb(): Database {
  if (globalForDb.__tomatoDb) {
    return globalForDb.__tomatoDb;
  }

  const { DATABASE_URL } = getServerEnv();

  let db: Database;
  if (shouldUseHttpTransport()) {
    const httpClient = neon(DATABASE_URL);
    const httpDb = drizzleHttp({ client: httpClient, schema });

    // Wrap interactive transaction calls so domain services work cleanly in
    // HTTP-only proxy environments while DB constraints still enforce integrity.
    (
      httpDb as unknown as {
        transaction: Database["transaction"];
      }
    ).transaction = async (callback) =>
      callback(
        httpDb as unknown as Parameters<
          Parameters<Database["transaction"]>[0]
        >[0]
      );

    db = httpDb as unknown as Database;
  } else {
    const pool =
      globalForDb.__tomatoPool ??
      new Pool({
        connectionString: DATABASE_URL,
        max: 5,
      });

    globalForDb.__tomatoPool = pool;
    db = drizzleServerless({ client: pool, schema });
  }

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
  const startedAt = performance.now();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1 AS ok`);
    return {
      connected: true,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (err) {
    return {
      connected: false,
      latencyMs: Math.round(performance.now() - startedAt),
      error: normalizeDbErrorMessage(err),
    };
  }
}
