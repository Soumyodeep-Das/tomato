import "server-only";

import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  clientProfiles,
  freelancerProfiles,
  freelancerSkills,
  profiles,
  skills,
} from "@/server/db/schema";
import { ConflictError, ForbiddenError, ValidationError } from "@/server/errors";
import type {
  ClientProfileInput,
  FreelancerProfileInput,
  OnboardingSubmissionInput,
} from "@/lib/validations/profile";

/**
 * Validates that every submitted skill UUID exists in the skills catalog.
 */
async function assertValidSkillIds(
  skillIds: string[],
  dbOrTx: Pick<ReturnType<typeof getDb>, "select">
) {
  const uniqueIds = [...new Set(skillIds)];
  const rows = await dbOrTx
    .select({ id: skills.id })
    .from(skills)
    .where(inArray(skills.id, uniqueIds));

  if (rows.length !== uniqueIds.length) {
    throw new ValidationError("One or more selected skills are invalid.", {
      skillIds: ["Please select valid skills from the catalog."],
    });
  }
  return uniqueIds;
}

/**
 * Creates the canonical Neon profile and role-specific profile in one ACID transaction.
 * Rejects duplicate onboarding or role modification once created.
 */
export async function completeOnboarding(params: {
  supabaseUserId: string;
  email: string;
  input: OnboardingSubmissionInput;
}) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: profiles.id,
        role: profiles.role,
        onboardingCompleted: profiles.onboardingCompleted,
      })
      .from(profiles)
      .where(eq(profiles.supabaseUserId, params.supabaseUserId))
      .limit(1);

    if (existing?.onboardingCompleted) {
      throw new ConflictError("Onboarding has already been completed.");
    }

    if (existing && existing.role !== params.input.role) {
      throw new ForbiddenError(
        "Account role cannot be changed once selected."
      );
    }

    let profileId = existing?.id;

    if (!existing) {
      const [inserted] = await tx
        .insert(profiles)
        .values({
          supabaseUserId: params.supabaseUserId,
          email: params.email,
          fullName: params.input.fullName,
          role: params.input.role,
          avatarPath: params.input.avatarPath ?? null,
          onboardingCompleted: true,
        })
        .returning({ id: profiles.id });

      profileId = inserted.id;
    } else {
      await tx
        .update(profiles)
        .set({
          fullName: params.input.fullName,
          avatarPath: params.input.avatarPath ?? null,
          onboardingCompleted: true,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, existing.id));
    }

    if (!profileId) {
      throw new Error("Failed to resolve profile ID during onboarding.");
    }

    if (params.input.role === "freelancer") {
      const validSkillIds = await assertValidSkillIds(params.input.skillIds, tx);

      await tx
        .insert(freelancerProfiles)
        .values({
          profileId,
          headline: params.input.headline,
          bio: params.input.bio,
          experienceLevel: params.input.experienceLevel,
          hourlyRateCents: params.input.hourlyRateCents,
          projectRateCents: params.input.projectRateCents,
          portfolioUrl: params.input.portfolioUrl ?? null,
          availabilityStatus: params.input.availabilityStatus,
        })
        .onConflictDoUpdate({
          target: freelancerProfiles.profileId,
          set: {
            headline: params.input.headline,
            bio: params.input.bio,
            experienceLevel: params.input.experienceLevel,
            hourlyRateCents: params.input.hourlyRateCents,
            projectRateCents: params.input.projectRateCents,
            portfolioUrl: params.input.portfolioUrl ?? null,
            availabilityStatus: params.input.availabilityStatus,
            updatedAt: new Date(),
          },
        });

      await tx
        .delete(freelancerSkills)
        .where(eq(freelancerSkills.freelancerId, profileId));

      await tx.insert(freelancerSkills).values(
        validSkillIds.map((skillId) => ({
          freelancerId: profileId,
          skillId,
        }))
      );
    } else {
      await tx
        .insert(clientProfiles)
        .values({
          profileId,
          companyName: params.input.companyName ?? null,
          description: params.input.description,
          websiteUrl: params.input.websiteUrl ?? null,
        })
        .onConflictDoUpdate({
          target: clientProfiles.profileId,
          set: {
            companyName: params.input.companyName ?? null,
            description: params.input.description,
            websiteUrl: params.input.websiteUrl ?? null,
            updatedAt: new Date(),
          },
        });
    }

    return {
      profileId,
      role: params.input.role,
    };
  });
}

/**
 * Updates an existing freelancer profile without modifying role.
 */
export async function updateFreelancerProfile(
  profileId: string,
  input: FreelancerProfileInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [profile] = await tx
      .select({ id: profiles.id, role: profiles.role })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);

    if (!profile || profile.role !== "freelancer") {
      throw new ForbiddenError("Only freelancer accounts can update this profile.");
    }

    const validSkillIds = await assertValidSkillIds(input.skillIds, tx);

    await tx
      .update(profiles)
      .set({
        fullName: input.fullName,
        ...(input.avatarPath !== undefined
          ? { avatarPath: input.avatarPath }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    await tx
      .update(freelancerProfiles)
      .set({
        headline: input.headline,
        bio: input.bio,
        experienceLevel: input.experienceLevel,
        hourlyRateCents: input.hourlyRateCents,
        projectRateCents: input.projectRateCents,
        portfolioUrl: input.portfolioUrl ?? null,
        availabilityStatus: input.availabilityStatus,
        updatedAt: new Date(),
      })
      .where(eq(freelancerProfiles.profileId, profileId));

    await tx
      .delete(freelancerSkills)
      .where(eq(freelancerSkills.freelancerId, profileId));

    await tx.insert(freelancerSkills).values(
      validSkillIds.map((skillId) => ({
        freelancerId: profileId,
        skillId,
      }))
    );
  });
}

/**
 * Updates an existing client profile without modifying role.
 */
export async function updateClientProfile(
  profileId: string,
  input: ClientProfileInput
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [profile] = await tx
      .select({ id: profiles.id, role: profiles.role })
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);

    if (!profile || profile.role !== "client") {
      throw new ForbiddenError("Only client accounts can update this profile.");
    }

    await tx
      .update(profiles)
      .set({
        fullName: input.fullName,
        ...(input.avatarPath !== undefined
          ? { avatarPath: input.avatarPath }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    await tx
      .update(clientProfiles)
      .set({
        companyName: input.companyName ?? null,
        description: input.description,
        websiteUrl: input.websiteUrl ?? null,
        updatedAt: new Date(),
      })
      .where(eq(clientProfiles.profileId, profileId));
  });
}
