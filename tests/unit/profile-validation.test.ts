import { describe, expect, it } from "vitest";
import { detectImageSignature } from "@/lib/file-signatures";
import {
  calculateClientProfileCompletion,
  calculateFreelancerProfileCompletion,
  onboardingSubmissionSchema,
} from "@/lib/validations/profile";

const SKILL_UUID = "11111111-1111-4111-8111-111111111111";

describe("profile & onboarding validation", () => {
  it("validates freelancer onboarding and converts dollar rates to integer cents", () => {
    const parsed = onboardingSubmissionSchema.safeParse({
      role: "freelancer",
      fullName: "Jordan Rivera",
      headline: "Senior Full-Stack Engineer",
      bio: "Experienced in Next.js, PostgreSQL, and milestone-driven product builds.",
      experienceLevel: "expert",
      skillIds: [SKILL_UUID],
      hourlyRateCents: "95",
      projectRateCents: "",
      portfolioUrl: "https://jordan.dev",
      availabilityStatus: "available",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success && parsed.data.role === "freelancer") {
      expect(parsed.data.hourlyRateCents).toBe(9500);
      expect(parsed.data.projectRateCents).toBeNull();
    }
  });

  it("rejects freelancer onboarding without skills or invalid URLs", () => {
    const parsed = onboardingSubmissionSchema.safeParse({
      role: "freelancer",
      fullName: "Jordan Rivera",
      headline: "Senior Full-Stack Engineer",
      bio: "Experienced in Next.js, PostgreSQL, and milestone-driven product builds.",
      experienceLevel: "expert",
      skillIds: [],
      portfolioUrl: "javascript:alert(1)",
    });

    expect(parsed.success).toBe(false);
  });

  it("computes freelancer and client profile completion accurately", () => {
    const partial = calculateFreelancerProfileCompletion({
      fullName: "Jordan",
      headline: "Engineer",
      bio: "Full bio here",
      skillCount: 2,
      hourlyRateCents: null,
      projectRateCents: null,
      portfolioUrl: null,
      avatarPath: null,
    });
    expect(partial.percentage).toBe(57);
    expect(partial.missingItems).toEqual([
      "Hourly or project rate",
      "Portfolio URL",
      "Profile photo",
    ]);

    const fullClient = calculateClientProfileCompletion({
      fullName: "Taylor Chen",
      description: "Hiring product engineers for milestone contracts.",
      companyName: "Northstar",
      websiteUrl: "https://northstar.example",
      avatarPath: "u/avatar.png",
    });
    expect(fullClient.percentage).toBe(100);
    expect(fullClient.missingItems).toEqual([]);
  });

  it("verifies image magic bytes and rejects spoofed payloads", () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpgBytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const textSpoof = new TextEncoder().encode("not really an image file");

    expect(detectImageSignature(pngBytes)).toBe("image/png");
    expect(detectImageSignature(jpgBytes)).toBe("image/jpeg");
    expect(detectImageSignature(textSpoof)).toBeNull();
  });
});
