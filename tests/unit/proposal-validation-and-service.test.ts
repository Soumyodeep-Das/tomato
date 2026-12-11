import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitProposalSchema } from "@/lib/validations/proposal";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
} from "@/server/errors";

const mockGetDb = vi.fn();
vi.mock("@/server/db", () => ({
  getDb: () => mockGetDb(),
}));

import {
  submitProposal,
  withdrawProposal,
} from "@/server/services/proposal-service";

const PROJ_ID = "11111111-1111-4111-8111-111111111111";

describe("proposal validation & service invariants", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects proposal when milestone sum does not match proposed price", () => {
    const res = submitProposalSchema.safeParse({
      projectId: PROJ_ID,
      coverLetter:
        "I have built similar milestone platforms and can deliver within budget.",
      proposedPriceCents: "2000",
      estimatedDurationDays: "14",
      milestones: [
        {
          title: "Phase 1",
          description: "Initial architecture and core schema delivery.",
          amountCents: "1000",
          dueDaysOffset: "7",
        },
        {
          title: "Phase 2",
          description: "Final integration and test suite handoff.",
          amountCents: "500",
          dueDaysOffset: "14",
        },
      ],
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid proposal with matching milestone sum", () => {
    const res = submitProposalSchema.safeParse({
      projectId: PROJ_ID,
      coverLetter:
        "I have built similar milestone platforms and can deliver within budget.",
      proposedPriceCents: "2000",
      estimatedDurationDays: "14",
      milestones: [
        {
          title: "Phase 1",
          description: "Initial architecture and core schema delivery.",
          amountCents: "1200",
          dueDaysOffset: "7",
        },
        {
          title: "Phase 2",
          description: "Final integration and test suite handoff.",
          amountCents: "800",
          dueDaysOffset: "14",
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("rejects proposal submission on non-open projects", async () => {
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => [
                    {
                      id: PROJ_ID,
                      title: "Closed",
                      clientId: "c-1",
                      status: "in_progress",
                    },
                  ],
                }),
              }),
            }),
          }),
        }),
    });

    const parsed = submitProposalSchema.parse({
      projectId: PROJ_ID,
      coverLetter:
        "I have built similar milestone platforms and can deliver within budget.",
      proposedPriceCents: "1000",
      estimatedDurationDays: "10",
      milestones: [
        {
          title: "Full Delivery",
          description: "Complete implementation and test verification.",
          amountCents: "1000",
          dueDaysOffset: "10",
        },
      ],
    });

    await expect(
      submitProposal("free-1", "Jordan", parsed)
    ).rejects.toBeInstanceOf(InvalidStateTransitionError);
  });

  it("blocks duplicate active proposal from same freelancer", async () => {
    let callIdx = 0;
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => {
                callIdx += 1;
                if (callIdx === 1) {
                  return {
                    for: () => ({
                      limit: async () => [
                        {
                          id: PROJ_ID,
                          title: "Open",
                          clientId: "c-1",
                          status: "open",
                        },
                      ],
                    }),
                  };
                }
                return {
                  limit: async () => [{ id: "existing-prop-1" }],
                };
              },
            }),
          }),
        }),
    });

    const parsed = submitProposalSchema.parse({
      projectId: PROJ_ID,
      coverLetter:
        "I have built similar milestone platforms and can deliver within budget.",
      proposedPriceCents: "1000",
      estimatedDurationDays: "10",
      milestones: [
        {
          title: "Full Delivery",
          description: "Complete implementation and test verification.",
          amountCents: "1000",
          dueDaysOffset: "10",
        },
      ],
    });

    await expect(
      submitProposal("free-1", "Jordan", parsed)
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("forbids non-owner from withdrawing another freelancer's proposal", async () => {
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => [
                    {
                      id: "prop-1",
                      projectId: PROJ_ID,
                      freelancerId: "owner-free",
                      status: "pending",
                    },
                  ],
                }),
              }),
            }),
          }),
        }),
    });

    await expect(
      withdrawProposal("other-free", "prop-1")
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
