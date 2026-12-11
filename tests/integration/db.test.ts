import { existsSync } from "node:fs";
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { checkDatabaseHealth, getDb } from "@/server/db";

if (existsSync(".env.local") && !process.env.DATABASE_URL) {
  process.loadEnvFile(".env.local");
}

const hasLiveDatabaseUrl =
  Boolean(process.env.DATABASE_URL) &&
  !process.env.DATABASE_URL?.includes("ep-example");

describe.skipIf(!hasLiveDatabaseUrl)(
  "Neon Serverless Drizzle integration",
  () => {
    it("executes SELECT 1 via checkDatabaseHealth()", async () => {
      const health = await checkDatabaseHealth();
      expect(health.connected).toBe(true);
      expect(health.latencyMs).toBeGreaterThanOrEqual(0);
    });

    it("supports interactive ACID transactions and rolls back on error", async () => {
      const db = getDb();

      await expect(
        db.transaction(async (tx) => {
          await tx.execute(
            sql`CREATE TEMP TABLE _tx_probe (val integer) ON COMMIT DROP`
          );
          await tx.execute(sql`INSERT INTO _tx_probe (val) VALUES (42)`);
          const res = await tx.execute(sql`SELECT val FROM _tx_probe`);
          expect(res.rows[0]).toEqual({ val: 42 });
          throw new Error("Force rollback");
        })
      ).rejects.toThrow("Force rollback");

      // After rollback, temp table must not exist in session
      await expect(
        db.execute(sql`SELECT * FROM _tx_probe`)
      ).rejects.toThrow();
    });
  }
);
