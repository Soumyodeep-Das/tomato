import { connection } from "next/server";
import { checkDatabaseHealth } from "@/server/db";

/**
 * Health check endpoint verifying Next.js runtime and live Neon PostgreSQL connectivity.
 */
export async function GET() {
  await connection();
  const dbHealth = await checkDatabaseHealth();

  return Response.json(
    {
      ok: dbHealth.connected,
      service: "tomato",
      status: dbHealth.connected ? "healthy" : "degraded",
      database: {
        connected: dbHealth.connected,
        latencyMs: dbHealth.latencyMs,
      },
      timestamp: new Date().toISOString(),
    },
    { status: dbHealth.connected ? 200 : 503 }
  );
}
