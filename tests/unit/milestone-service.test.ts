import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateMilestoneReadiness } from "@/lib/validations/milestone";
import { ForbiddenError, InvalidStateTransitionError } from "@/server/errors";

const mockGetDb = vi.fn();
vi.mock("@/server/db", () => ({
  getDb: () => mockGetDb(),
}));

import {
  deleteMilestone,
  updateMilestone,
} from "@/server/services/milestone-service";

const MS_1 = "11111111-1111-4111-8111-111111111111";
const MS_2 = "22222222-2222-4222-8222-222222222222";

describe("milestone dependency readiness & modification guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks milestone submission until predecessor milestone is approved", () => {
    const all = [
      { id: MS_1, sequenceNumber: 1, title: "Design", status: "submitted" as const },
      { id: MS_2, sequenceNumber: 2, title: "Build", status: "pending" as const },
    ];

    const blocked = evaluateMilestoneReadiness(
      { id: MS_2, status: "pending", dependsOnMilestoneId: MS_1 },
      all
    );
    expect(blocked.isBlockedByDependency).toBe(true);
    expect(blocked.canFreelancerSubmit).toBe(false);
    expect(blocked.blockingMilestone?.sequenceNumber).toBe(1);

    const unblocked = evaluateMilestoneReadiness(
      { id: MS_2, status: "pending", dependsOnMilestoneId: MS_1 },
      [
        { id: MS_1, sequenceNumber: 1, title: "Design", status: "approved" },
        { id: MS_2, sequenceNumber: 2, title: "Build", status: "pending" },
      ]
    );
    expect(unblocked.isBlockedByDependency).toBe(false);
    expect(unblocked.canFreelancerSubmit).toBe(true);
  });

  it("forbids non-owner from updating or deleting milestones", async () => {
    let idx = 0;
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => {
                    idx += 1;
                    if (idx === 1) {
                      return [
                        {
                          id: MS_1,
                          projectId: "proj-1",
                          status: "pending",
                          sequenceNumber: 1,
                        },
                      ];
                    }
                    return [
                      {
                        id: "proj-1",
                        clientId: "real-owner",
                        status: "in_progress",
                      },
                    ];
                  },
                }),
              }),
            }),
          }),
        }),
    });

    await expect(
      updateMilestone("attacker", {
        milestoneId: MS_1,
        title: "Hacked",
        description: "Attempting unauthorized edit.",
        agreedAmountCents: 10000,
        deadline: new Date("2027-01-01"),
        dependsOnMilestoneId: null,
      })
    ).rejects.toBeInstanceOf(ForbiddenError);

    idx = 0;
    await expect(deleteMilestone("attacker", MS_1)).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  it("blocks modifying an approved or submitted milestone", async () => {
    let idx = 0;
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => {
                    idx += 1;
                    if (idx === 1) {
                      return [
                        {
                          id: MS_1,
                          projectId: "proj-1",
                          status: "approved",
                          sequenceNumber: 1,
                        },
                      ];
                    }
                    return [
                      {
                        id: "proj-1",
                        clientId: "real-owner",
                        status: "in_progress",
                      },
                    ];
                  },
                }),
              }),
            }),
          }),
        }),
    });

    await expect(
      updateMilestone("real-owner", {
        milestoneId: MS_1,
        title: "Changed",
        description: "Attempting edit on approved milestone.",
        agreedAmountCents: 10000,
        deadline: new Date("2027-01-01"),
        dependsOnMilestoneId: null,
      })
    ).rejects.toBeInstanceOf(InvalidStateTransitionError);
  });
});
