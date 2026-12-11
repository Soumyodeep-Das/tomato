import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  InvalidStateTransitionError,
} from "@/server/errors";
import { reviewDeliverableSchema, submitDeliverableSchema } from "@/lib/validations/deliverable";

const { mockTransaction, mockSelectQueue } = vi.hoisted(() => ({
  mockTransaction: vi.fn(),
  mockSelectQueue: [] as unknown[],
}));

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
      values: vi.fn(() => ({
        returning: vi.fn().mockResolvedValue([{ id: "del-new" }]),
      })),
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

import {
  reviewDeliverable,
  submitDeliverable,
} from "@/server/services/deliverable-service";

describe("Stage 14: Deliverable Validation & Service Rules", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSelectQueue.length = 0;
    mockTransaction.mockImplementation(async (fn) => fn(makeTx()));
  });

  it("requires actionable feedback of at least 10 chars when rejecting", () => {
    const badReject = reviewDeliverableSchema.safeParse({
      deliverableId: "11111111-1111-4111-8111-111111111111",
      decision: "rejected",
      feedback: "too short",
    });
    expect(badReject.success).toBe(false);

    const goodApprove = reviewDeliverableSchema.safeParse({
      deliverableId: "11111111-1111-4111-8111-111111111111",
      decision: "approved",
      feedback: "",
    });
    expect(goodApprove.success).toBe(true);
  });

  it("rejects non-http external links in deliverable submission", () => {
    const parsed = submitDeliverableSchema.safeParse({
      milestoneId: "11111111-1111-4111-8111-111111111111",
      description: "Completed the milestone implementation with full test suite.",
      externalLinks: [{ label: "Bad Link", url: "javascript:alert(1)" }],
    });
    expect(parsed.success).toBe(false);
  });

  it("blocks deliverable submission by a freelancer not assigned to the project", async () => {
    mockSelectQueue.push(
      [{ id: "m1", projectId: "p1", status: "pending", sequenceNumber: 1, title: "M1", dependsOnMilestoneId: null }],
      [{ id: "p1", title: "Proj", clientId: "client-1", assignedFreelancerId: "other-fl", status: "in_progress" }]
    );

    await expect(
      submitDeliverable("attacker-fl", "Mallory", {
        milestoneId: "11111111-1111-4111-8111-111111111111",
        description: "Attempting unauthorized deliverable upload for milestone.",
        submissionNotes: null,
        externalLinks: [],
        attachments: [],
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("enforces milestone dependency before allowing deliverable submission", async () => {
    mockSelectQueue.push(
      [{ id: "m2", projectId: "p1", status: "pending", sequenceNumber: 2, title: "M2", dependsOnMilestoneId: "m1" }],
      [{ id: "p1", title: "Proj", clientId: "client-1", assignedFreelancerId: "fl-1", status: "in_progress" }],
      [{ sequenceNumber: 1, title: "M1", status: "submitted" }]
    );

    await expect(
      submitDeliverable("fl-1", "Alice", {
        milestoneId: "22222222-2222-4222-8222-222222222222",
        description: "Submitting M2 early before M1 has been approved.",
        submissionNotes: null,
        externalLinks: [],
        attachments: [],
      })
    ).rejects.toThrow(InvalidStateTransitionError);
  });

  it("increments versionNumber to v2 on resubmission after rejection", async () => {
    mockSelectQueue.push(
      [{ id: "m1", projectId: "p1", status: "rejected", sequenceNumber: 1, title: "M1", dependsOnMilestoneId: null }],
      [{ id: "p1", title: "Proj", clientId: "client-1", assignedFreelancerId: "fl-1", status: "in_progress" }],
      [{ maxVer: 1 }]
    );

    const res = await submitDeliverable("fl-1", "Alice", {
      milestoneId: "11111111-1111-4111-8111-111111111111",
      description: "Addressed all client feedback from v1 review.",
      submissionNotes: "Updated layout and tests.",
      externalLinks: [],
      attachments: [],
    });

    expect(res.versionNumber).toBe(2);
    expect(res.deliverableId).toBe("del-new");
  });

  it("blocks review by a non-owner client (IDOR prevention)", async () => {
    mockSelectQueue.push(
      [{ id: "d1", milestoneId: "m1", status: "pending_review", versionNumber: 1 }],
      [{ id: "m1", projectId: "p1", status: "submitted", sequenceNumber: 1, title: "M1" }],
      [{ id: "p1", title: "Proj", clientId: "real-owner", assignedFreelancerId: "fl-1", status: "in_progress" }]
    );

    await expect(
      reviewDeliverable("other-client", {
        deliverableId: "33333333-3333-4333-8333-333333333333",
        decision: "approved",
        feedback: "",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("prevents double review of an already reviewed deliverable", async () => {
    mockSelectQueue.push(
      [{ id: "d1", milestoneId: "m1", status: "approved", versionNumber: 1 }],
      [{ id: "m1", projectId: "p1", status: "approved", sequenceNumber: 1, title: "M1" }],
      [{ id: "p1", title: "Proj", clientId: "real-owner", assignedFreelancerId: "fl-1", status: "in_progress" }]
    );

    await expect(
      reviewDeliverable("real-owner", {
        deliverableId: "33333333-3333-4333-8333-333333333333",
        decision: "rejected",
        feedback: "Trying to reject an already approved deliverable.",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("supports rejection by owner and unlocks revision state", async () => {
    mockSelectQueue.push(
      [{ id: "d1", milestoneId: "m1", status: "pending_review", versionNumber: 1 }],
      [{ id: "m1", projectId: "p1", status: "submitted", sequenceNumber: 1, title: "M1" }],
      [{ id: "p1", title: "Proj", clientId: "real-owner", assignedFreelancerId: "fl-1", status: "in_progress" }]
    );

    const res = await reviewDeliverable("real-owner", {
      deliverableId: "33333333-3333-4333-8333-333333333333",
      decision: "rejected",
      feedback: "Please refine responsive spacing on mobile screens.",
    });

    expect(res.decision).toBe("rejected");
    expect(res.projectId).toBe("p1");
  });
});
