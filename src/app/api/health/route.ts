import { connection } from "next/server";

/**
 * Health check endpoint verifying Next.js runtime readiness.
 * Database connectivity check will be added in Stage 4.
 */
export async function GET() {
  await connection();

  return Response.json(
    {
      ok: true,
      service: "tomato",
      status: "healthy",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
