/**
 * Server-side Next.js startup hook.
 * Configures Node's dual-stack Happy Eyeballs attempt timeout so cross-region
 * PostgreSQL / Supabase TLS handshakes do not prematurely abort at Node's
 * 250ms default on dual-stack networks where IPv6 is unreachable.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const net = await import("node:net");
    if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
      net.setDefaultAutoSelectFamilyAttemptTimeout(3000);
    }
  }
}
