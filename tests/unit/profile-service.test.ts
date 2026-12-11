import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, ForbiddenError } from "@/server/errors";

const mockSelect = vi.fn();
const mockGetDb = vi.fn();

vi.mock("@/server/db", () => ({
  getDb: () => mockGetDb(),
}));

import {
  completeOnboarding,
  updateClientProfile,
  updateFreelancerProfile,
} from "@/server/services/profile-service";

function makeTxWithProfile(existingProfile: {
  id: string;
  role: "client" | "freelancer";
  onboardingCompleted?: boolean;
}) {
  mockSelect.mockImplementation(() => ({
    from: () => ({
      where: () => ({
        limit: async () => [existingProfile],
      }),
    }),
  }));

  return {
    transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        select: mockSelect,
      }),
  };
}

describe("profile service role immutability & onboarding guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects duplicate onboarding once completed", async () => {
    mockGetDb.mockReturnValue(
      makeTxWithProfile({
        id: "prof-1",
        role: "client",
        onboardingCompleted: true,
      })
    );

    await expect(
      completeOnboarding({
        supabaseUserId: "user-1",
        email: "user@example.com",
        input: {
          role: "client",
          fullName: "Alex Mercer",
          companyName: undefined,
          description: "Looking to hire experienced engineers.",
          websiteUrl: undefined,
        },
      })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("blocks role change when an incomplete profile already has a role", async () => {
    mockGetDb.mockReturnValue(
      makeTxWithProfile({
        id: "prof-1",
        role: "client",
        onboardingCompleted: false,
      })
    );

    await expect(
      completeOnboarding({
        supabaseUserId: "user-1",
        email: "user@example.com",
        input: {
          role: "freelancer",
          fullName: "Alex Mercer",
          headline: "Full-Stack Developer",
          bio: "Experienced TypeScript and PostgreSQL developer.",
          experienceLevel: "intermediate",
          skillIds: ["11111111-1111-4111-8111-111111111111"],
          hourlyRateCents: null,
          projectRateCents: null,
          portfolioUrl: undefined,
          availabilityStatus: "available",
        },
      })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("forbids client accounts from calling updateFreelancerProfile", async () => {
    mockGetDb.mockReturnValue(
      makeTxWithProfile({
        id: "prof-1",
        role: "client",
      })
    );

    await expect(
      updateFreelancerProfile("prof-1", {
        fullName: "Alex",
        headline: "Engineer",
        bio: "Long enough biography string for validation.",
        experienceLevel: "expert",
        skillIds: ["11111111-1111-4111-8111-111111111111"],
        hourlyRateCents: null,
        projectRateCents: null,
        portfolioUrl: undefined,
        availabilityStatus: "available",
      })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("forbids freelancer accounts from calling updateClientProfile", async () => {
    mockGetDb.mockReturnValue(
      makeTxWithProfile({
        id: "prof-2",
        role: "freelancer",
      })
    );

    await expect(
      updateClientProfile("prof-2", {
        fullName: "Alex",
        companyName: undefined,
        description: "Client organization description here.",
        websiteUrl: undefined,
      })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
