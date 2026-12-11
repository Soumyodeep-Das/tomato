import { afterEach, describe, expect, it, vi } from "vitest";
import { checkDatabaseHealth, getDb } from "@/server/db";

describe("database client wrapper", () => {
  const originalUrl = process.env.DATABASE_URL;
  const originalTransport = process.env.NEON_TRANSPORT;
  const originalProxy = process.env.HTTPS_PROXY;

  afterEach(() => {
    process.env.DATABASE_URL = originalUrl;
    if (originalTransport === undefined) {
      delete process.env.NEON_TRANSPORT;
    } else {
      process.env.NEON_TRANSPORT = originalTransport;
    }
    if (originalProxy === undefined) {
      delete process.env.HTTPS_PROXY;
    } else {
      process.env.HTTPS_PROXY = originalProxy;
    }
    vi.restoreAllMocks();
  });

  it("returns degraded health status cleanly when DATABASE_URL is missing", async () => {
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

  it("supports proxy-safe HTTP transport with compatible .transaction() helper", async () => {
    const globalForDb = globalThis as unknown as {
      __tomatoPool?: unknown;
      __tomatoDb?: unknown;
    };
    const prevPool = globalForDb.__tomatoPool;
    const prevDb = globalForDb.__tomatoDb;
    const prevEnv = { ...process.env };
    globalForDb.__tomatoPool = undefined;
    globalForDb.__tomatoDb = undefined;
    process.env.DATABASE_URL = "postgresql://user:pass@ep-demo.neon.tech/neondb";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.NEON_TRANSPORT = "http";

    const db = getDb();
    const out = await db.transaction(async (tx) => {
      expect(typeof tx.select).toBe("function");
      return "ok";
    });
    expect(out).toBe("ok");

    process.env = prevEnv;
    globalForDb.__tomatoPool = prevPool;
    globalForDb.__tomatoDb = prevDb;
  });
});
