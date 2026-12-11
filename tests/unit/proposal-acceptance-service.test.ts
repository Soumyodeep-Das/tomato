import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, InvalidStateTransitionError } from "@/server/errors";

const mockGetDb = vi.fn();
vi.mock("@/server/db", () => ({
  getDb: () => mockGetDb(),
}));

import {
  acceptProposal,
  rejectProposal,
} from "@/server/services/proposal-acceptance-service";

describe("proposal acceptance & project assignment invariants", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("forbids accepting a proposal on another client's project", async () => {
    let selectIdx = 0;
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => {
                    selectIdx += 1;
                    if (selectIdx === 1) {
                      return [
                        {
                          id: "prop-1",
                          projectId: "proj-1",
                          freelancerId: "free-1",
                          status: "pending",
                          proposedPriceCents: 100000,
                          estimatedDurationDays: 10,
                        },
                      ];
                    }
                    return [
                      {
                        id: "proj-1",
                        clientId: "real-owner",
                        status: "open",
                        acceptedProposalId: null,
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
      acceptProposal("other-client", "prop-1")
    ).rejects.toBeInstanceOf(ForbiddenError);

    selectIdx = 0;
    await expect(
      rejectProposal("other-client", "prop-1")
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects accepting a proposal when project already has an accepted proposal", async () => {
    let selectIdx = 0;
    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => ({
                for: () => ({
                  limit: async () => {
                    selectIdx += 1;
                    if (selectIdx === 1) {
                      return [
                        {
                          id: "prop-2",
                          projectId: "proj-1",
                          freelancerId: "free-2",
                          status: "pending",
                        },
                      ];
                    }
                    return [
                      {
                        id: "proj-1",
                        clientId: "owner-1",
                        status: "in_progress",
                        acceptedProposalId: "prop-1",
                      },
                    ];
                  },
                }),
              }),
            }),
          }),
        }),
    });

    await expect(acceptProposal("owner-1", "prop-2")).rejects.toBeInstanceOf(
      InvalidStateTransitionError
    );
  });

  it("atomically accepts winner, rejects competitors, assigns freelancer, and creates sequential milestones", async () => {
    let selectIdx = 0;
    const insertedTables: Array<{ table: unknown; values: unknown }> = [];
    const updatedTables: Array<{ set: unknown }> = [];
    let msInsertCount = 0;

    mockGetDb.mockReturnValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          select: () => ({
            from: () => ({
              where: () => {
                selectIdx += 1;
                if (selectIdx === 1) {
                  return {
                    for: () => ({
                      limit: async () => [
                        {
                          id: "prop-win",
                          projectId: "proj-1",
                          freelancerId: "free-win",
                          status: "pending",
                          proposedPriceCents: 300000,
                          estimatedDurationDays: 20,
                        },
                      ],
                    }),
                  };
                }
                if (selectIdx === 2) {
                  return {
                    for: () => ({
                      limit: async () => [
                        {
                          id: "proj-1",
                          title: "Portal Build",
                          clientId: "owner-1",
                          status: "open",
                          acceptedProposalId: null,
                          deadline: new Date("2027-01-15T00:00:00Z"),
                        },
                      ],
                    }),
                  };
                }
                return {
                  orderBy: async () => [
                    {
                      sequenceNumber: 1,
                      title: "M1 Design",
                      description: "Design tokens and wireframes.",
                      amountCents: 100000,
                      dueDaysOffset: 7,
                    },
                    {
                      sequenceNumber: 2,
                      title: "M2 Build",
                      description: "Full implementation and tests.",
                      amountCents: 200000,
                      dueDaysOffset: 20,
                    },
                  ],
                };
              },
            }),
          }),
          update: () => ({
            set: (vals: unknown) => {
              updatedTables.push({ set: vals });
              return {
                where: () => ({
                  returning: async () => [{ freelancerId: "free-loser" }],
                }),
              };
            },
          }),
          insert: (table: unknown) => ({
            values: (values: unknown) => {
              insertedTables.push({ table, values });
              return {
                returning: async () => {
                  msInsertCount += 1;
                  return [{ id: `ms-${msInsertCount}` }];
                },
              };
            },
          }),
        }),
    });

    const result = await acceptProposal("owner-1", "prop-win");

    expect(result).toEqual({
      projectId: "proj-1",
      acceptedProposalId: "prop-win",
      assignedFreelancerId: "free-win",
      milestoneCount: 2,
    });

    // Verify M2 depends on M1
    expect(insertedTables[0].values).toMatchObject({
      sequenceNumber: 1,
      dependsOnMilestoneId: null,
    });
    expect(insertedTables[1].values).toMatchObject({
      sequenceNumber: 2,
      dependsOnMilestoneId: "ms-1",
    });

    // Notifications + activity log created
    const notifInsert = insertedTables[2].values as Array<{ type: string }>;
    expect(notifInsert.map((n) => n.type)).toEqual([
      "proposal_accepted",
      "proposal_rejected",
    ]);
  });
});
