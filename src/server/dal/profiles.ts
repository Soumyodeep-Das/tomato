import "server-only";

import { desc, eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/server/db";
import {
  clientProfiles,
  freelancerProfiles,
  freelancerSkills,
  profiles,
  projects,
  reviews,
  skills,
} from "@/server/db/schema";

export const getFullProfileById = cache(async (profileId: string) => {
  const db = getDb();

  const [base] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!base) return null;

  if (base.role === "freelancer") {
    const [freelancer] = await db
      .select()
      .from(freelancerProfiles)
      .where(eq(freelancerProfiles.profileId, profileId))
      .limit(1);

    const skillRows = await db
      .select({
        id: skills.id,
        slug: skills.slug,
        name: skills.name,
      })
      .from(freelancerSkills)
      .innerJoin(skills, eq(freelancerSkills.skillId, skills.id))
      .where(eq(freelancerSkills.freelancerId, profileId));

    return {
      ...base,
      freelancer: freelancer ?? null,
      client: null,
      skills: skillRows,
    };
  }

  const [client] = await db
    .select()
    .from(clientProfiles)
    .where(eq(clientProfiles.profileId, profileId))
    .limit(1);

  return {
    ...base,
    freelancer: null,
    client: client ?? null,
    skills: [],
  };
});

export const getPublicFreelancerProfile = cache(async (profileId: string) => {
  const db = getDb();

  const [row] = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      role: profiles.role,
      avatarPath: profiles.avatarPath,
      onboardingCompleted: profiles.onboardingCompleted,
      createdAt: profiles.createdAt,
      headline: freelancerProfiles.headline,
      bio: freelancerProfiles.bio,
      experienceLevel: freelancerProfiles.experienceLevel,
      hourlyRateCents: freelancerProfiles.hourlyRateCents,
      projectRateCents: freelancerProfiles.projectRateCents,
      portfolioUrl: freelancerProfiles.portfolioUrl,
      availabilityStatus: freelancerProfiles.availabilityStatus,
      ratingAvg: freelancerProfiles.ratingAvg,
      reviewsCount: freelancerProfiles.reviewsCount,
      completedProjectsCount: freelancerProfiles.completedProjectsCount,
    })
    .from(profiles)
    .innerJoin(
      freelancerProfiles,
      eq(profiles.id, freelancerProfiles.profileId)
    )
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (!row || !row.onboardingCompleted || row.role !== "freelancer") {
    return null;
  }

  const [skillRows, reviewRows] = await Promise.all([
    db
      .select({
        id: skills.id,
        slug: skills.slug,
        name: skills.name,
      })
      .from(freelancerSkills)
      .innerJoin(skills, eq(freelancerSkills.skillId, skills.id))
      .where(eq(freelancerSkills.freelancerId, profileId)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        projectTitle: projects.title,
        clientName: profiles.fullName,
        companyName: clientProfiles.companyName,
      })
      .from(reviews)
      .innerJoin(projects, eq(reviews.projectId, projects.id))
      .innerJoin(clientProfiles, eq(reviews.clientId, clientProfiles.profileId))
      .innerJoin(profiles, eq(clientProfiles.profileId, profiles.id))
      .where(eq(reviews.freelancerId, profileId))
      .orderBy(desc(reviews.createdAt))
      .limit(20),
  ]);

  return {
    ...row,
    skills: skillRows,
    reviews: reviewRows,
  };
});
