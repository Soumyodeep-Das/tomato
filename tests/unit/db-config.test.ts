import { afterEach, describe, expect, it, vi } from "vitest";
import { checkDatabaseHealth } from "@/server/db";

describe("database client wrapper", () => {
  const originalUrl = process.env.DATABASE_URL;

  afterEach(() => {
    process.env.DATABASE_URL = originalUrl;
    vi.restoreAllMocks();
  });

  it("returns degraded health status cleanly when DATABASE_URL is missing", async () => {
    // Clear cached singleton on globalThis so getDb() re-evaluates env
    const globalForDb = globalThis as unknown as {
      __tomatoPool?: unknown;
      __tomatoDb?: unknown;
    };
    const prevPool = globalForDb.__tomatoPool;
    const prevDb = globalForDb.__tomatoDb;
    globalForDb.__tomatoPool = undefined;
    globalForDb.__tomatoDb = undefined;
    process.env.DATABASE_URL = "";

    const health = await checkDatabaseHealth();
    expect(health.connected).toBe(false);
    expect(health.error).toMatch(/DATABASE_URL/i);

    globalForDb.__tomatoPool = prevPool;
    globalForDb.__tomatoDb = prevDb;
  });
});
