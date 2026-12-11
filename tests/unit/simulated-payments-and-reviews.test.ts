import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
} from "@/server/errors";
import { submitProjectReviewSchema } from "@/lib/validations/review";

const { mockTransaction, mockSelectQueue, mockInsertedValues } = vi.hoisted(
  () => ({
    mockTransaction: vi.fn(),
    mockSelectQueue: [] as unknown[],
    mockInsertedValues: [] as Array<Record<string, unknown>>,
  })
);

function makeTx() {
  return {
    select: vi.fn(() => {
      const nextResult = mockSelectQueue.shift() ?? [];
      const builder: Record<string, unknown> = {};
      const terminal = Promise.resolve(nextResult);
      builder.from = vi.fn(() => builder);
      builder.where = vi.fn(() => builder);
      builder.for = vi.fn(() => builder);
      builder.limit = vi.fn(() => terminal);
      builder.then = terminal.then.bind(terminal);
      return builder;
    }),
    insert: vi.fn(() => ({
      values: vi.fn((vals: Record<string, unknown>) => {
        if (!Array.isArray(vals)) {
          mockInsertedValues.push(vals);
        }
        return {
          returning: vi.fn().mockResolvedValue([{ id: "rec-1" }]),
        };
      }),
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn().mockResolvedValue([]),
      })),
    })),
  };
}

vi.mock("@/server/db", () => ({
  getDb: () => ({
    transaction: mockTransaction,
  }),
}));

import { reviewDeliverable } from "@/server/services/deliverable-service";
import { submitProjectReview } from "@/server/services/review-service";

describe("Stage 15: Simulated Payments & Post-Completion Reviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSelectQueue.length = 0;
    mockInsertedValues.length = 0;
    mockTransaction.mockImplementation(async (fn) => fn(makeTx()));
  });

  it("creates a simulated payment record marked isSimulated=true and completes the project when all milestones are approved", async () => {
    mockSelectQueue.push(
      [{ id: "d1", milestoneId: "m1", status: "pending_review", versionNumber: 1 }],
      [
        {
          id: "m1",
          projectId: "p1",
          status: "submitted",
          sequenceNumber: 1,
          title: "Final Release",
          agreedAmountCents: 150000,
        },
      ],
      [
        {
          id: "p1",
          title: "TOMATO Storefront",
          clientId: "client-1",
          assignedFreelancerId: "fl-1",
          status: "in_progress",
        },
      ],
      [{ id: "m1", status: "approved" }]
    );

    const res = await reviewDeliverable("client-1", {
      deliverableId: "11111111-1111-4111-8111-111111111111",
      decision: "approved",
      feedback: "Looks crisp and meets every acceptance criterion.",
    });

    expect(res.decision).toBe("approved");
    expect(res.simulatedPaymentId).toBe("rec-1");
    expect(res.projectCompleted).toBe(true);

    const simPaymentInsert = mockInsertedValues.find(
      (v) => v.status === "released_simulated"
    );
    expect(simPaymentInsert).toBeDefined();
    expect(simPaymentInsert?.isSimulated).toBe(true);
    expect(simPaymentInsert?.amountCents).toBe(150000);
    expect(String(simPaymentInsert?.referenceCode)).toMatch(/^SIM-/);
  });

  it("keeps project in_progress when another milestone is still pending", async () => {
    mockSelectQueue.push(
      [{ id: "d1", milestoneId: "m1", status: "pending_review", versionNumber: 1 }],
      [
        {
          id: "m1",
          projectId: "p1",
          status: "submitted",
          sequenceNumber: 1,
          title: "Phase 1",
          agreedAmountCents: 50000,
        },
      ],
      [
        {
          id: "p1",
          title: "TOMATO Storefront",
          clientId: "client-1",
          assignedFreelancerId: "fl-1",
          status: "in_progress",
        },
      ],
      [
        { id: "m1", status: "approved" },
        { id: "m2", status: "pending" },
      ]
    );

    const res = await reviewDeliverable("client-1", {
      deliverableId: "11111111-1111-4111-8111-111111111111",
      decision: "approved",
      feedback: "",
    });

    expect(res.simulatedPaymentId).toBe("rec-1");
    expect(res.projectCompleted).toBe(false);
  });

  it("validates star rating bounds and review comment length", () => {
    expect(
      submitProjectReviewSchema.safeParse({
        projectId: "11111111-1111-4111-8111-111111111111",
        rating: 6,
        comment: "Great delivery!",
      }).success
    ).toBe(false);

    expect(
      submitProjectReviewSchema.safeParse({
        projectId: "11111111-1111-4111-8111-111111111111",
        rating: 5,
        comment: "Excellent communication and crisp execution.",
      }).success
    ).toBe(true);
  });

  it("forbids non-owner review and blocks reviews before project completion", async () => {
    mockSelectQueue.push([
      {
        id: "p1",
        title: "Proj",
        clientId: "real-owner",
        assignedFreelancerId: "fl-1",
        status: "completed",
      },
    ]);

    await expect(
      submitProjectReview("attacker", "Mallory", {
        projectId: "11111111-1111-4111-8111-111111111111",
        rating: 1,
        comment: "Unauthorized review attempt.",
      })
    ).rejects.toThrow(ForbiddenError);

    mockSelectQueue.push([
      {
        id: "p1",
        title: "Proj",
        clientId: "real-owner",
        assignedFreelancerId: "fl-1",
        status: "in_progress",
      },
    ]);

    await expect(
      submitProjectReview("real-owner", "Client", {
        projectId: "11111111-1111-4111-8111-111111111111",
        rating: 5,
        comment: "Too early to review before completion.",
      })
    ).rejects.toThrow(InvalidStateTransitionError);
  });

  it("prevents duplicate review on an already reviewed project", async () => {
    mockSelectQueue.push(
      [
        {
          id: "p1",
          title: "Proj",
          clientId: "real-owner",
          assignedFreelancerId: "fl-1",
          status: "completed",
        },
      ],
      [{ id: "rev-existing" }]
    );

    await expect(
      submitProjectReview("real-owner", "Client", {
        projectId: "11111111-1111-4111-8111-111111111111",
        rating: 5,
        comment: "Attempting duplicate review.",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("publishes project review for completed project", async () => {
    mockSelectQueue.push(
      [
        {
          id: "p1",
          title: "Proj",
          clientId: "real-owner",
          assignedFreelancerId: "fl-1",
          status: "completed",
        },
      ],
      [],
      [{ count: 3, avg: "4.67" }]
    );

    const res = await submitProjectReview("real-owner", "Client", {
      projectId: "11111111-1111-4111-8111-111111111111",
      rating: 5,
      comment: "Delivered all milestones cleanly on schedule.",
    });

    expect(res.reviewId).toBe("rec-1");
    expect(res.rating).toBe(5);
  });
});
