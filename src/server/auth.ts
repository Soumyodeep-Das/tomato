import "server-only";

import type { User } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getDb } from "@/server/db";
import { profiles } from "@/server/db/schema";
import { ForbiddenError, UnauthenticatedError } from "@/server/errors";

export type UserRole = "client" | "freelancer";

export interface AuthenticatedProfile {
  id: string;
  supabaseUserId: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarPath: string | null;
  onboardingCompleted: boolean;
}

export interface AuthenticatedContext {
  authUser: User;
  profile: AuthenticatedProfile | null;
}

export interface OnboardedContext {
  authUser: User;
  profile: AuthenticatedProfile;
}

/**
 * Resolves the verified Supabase Auth user and matching Neon profile
 * once per server render/request via React cache().
 */
export const getAuthenticatedContext = cache(
  async (): Promise<AuthenticatedContext | null> => {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const db = getDb();
    const [profile] = await db
      .select({
        id: profiles.id,
        supabaseUserId: profiles.supabaseUserId,
        email: profiles.email,
        fullName: profiles.fullName,
        role: profiles.role,
        avatarPath: profiles.avatarPath,
        onboardingCompleted: profiles.onboardingCompleted,
      })
      .from(profiles)
      .where(eq(profiles.supabaseUserId, user.id))
      .limit(1);

    return {
      authUser: user,
      profile: profile ?? null,
    };
  }
);

/**
 * Page-level guard: redirects unauthenticated visitors to /login.
 */
export async function requirePageAuth(): Promise<AuthenticatedContext> {
  await connection();
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

/**
 * Page-level guard requiring completed onboarding and optionally a specific role.
 */
export async function requireOnboardedPage(
  expectedRole?: UserRole
): Promise<OnboardedContext> {
  const ctx = await requirePageAuth();

  if (!ctx.profile || !ctx.profile.onboardingCompleted) {
    redirect("/onboarding");
  }

  if (expectedRole && ctx.profile.role !== expectedRole) {
    redirect(
      ctx.profile.role === "client"
        ? "/client/dashboard"
        : "/freelancer/dashboard"
    );
  }

  return {
    authUser: ctx.authUser,
    profile: ctx.profile,
  };
}

/**
 * Action/API guard: throws UnauthenticatedError if no valid Supabase session exists.
 */
export async function requireActionAuth(): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new UnauthenticatedError();
  }
  return ctx;
}

/**
 * Action/API guard requiring completed onboarding and optional role match.
 */
export async function requireOnboardedAction(
  expectedRole?: UserRole
): Promise<OnboardedContext> {
  const ctx = await requireActionAuth();

  if (!ctx.profile || !ctx.profile.onboardingCompleted) {
    throw new ForbiddenError(
      "Please complete onboarding before performing this action."
    );
  }

  if (expectedRole && ctx.profile.role !== expectedRole) {
    throw new ForbiddenError(
      `This action is restricted to ${expectedRole} accounts.`
    );
  }

  return {
    authUser: ctx.authUser,
    profile: ctx.profile,
  };
}
