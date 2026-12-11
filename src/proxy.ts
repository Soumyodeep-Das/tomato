import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";

const AUTH_GUEST_ONLY_PATHS = ["/login", "/register", "/forgot-password"];

const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/client",
  "/freelancer",
  "/settings",
  "/notifications",
];

function isProtectedProjectSubroute(pathname: string): boolean {
  return /^\/projects\/[^/]+\/(apply|workspace|milestones|history)(\/|$)/.test(
    pathname
  );
}

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/projects" ||
    PROTECTED_PATH_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) ||
    isProtectedProjectSubroute(pathname)
  );
}

function isGuestOnlyAuthPath(pathname: string): boolean {
  return AUTH_GUEST_ONLY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

/**
 * Next.js 16 request proxy: verifies Supabase JWT claims, refreshes session
 * cookies, and performs optimistic auth redirects for protected routes.
 */
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    getPublicEnv();

  const supabase = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Do not run logic between createServerClient and getClaims()
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const isAuthenticated = !error && Boolean(claimsData?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!isAuthenticated && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && isGuestOnlyAuthPath(pathname)) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|site.webmanifest|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
