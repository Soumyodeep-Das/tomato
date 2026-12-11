import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/server/errors";

const { mockReturning, mockSet } = vi.hoisted(() => ({
  mockReturning: vi.fn(),
  mockSet: vi.fn(),
}));

vi.mock("@/server/db", () => ({
  getDb: () => ({
    update: vi.fn(() => ({
      set: vi.fn((vals) => {
        mockSet(vals);
        return {
          where: vi.fn(() => ({
            returning: mockReturning,
          })),
        };
      }),
    })),
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const { mockRequireOnboardedAction } = vi.hoisted(() => ({
  mockRequireOnboardedAction: vi.fn(),
}));

vi.mock("@/server/auth", () => ({
  requireOnboardedAction: mockRequireOnboardedAction,
}));

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/server/actions/notifications";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/services/notification-service";

describe("Stage 16: Notifications Inbox & IDOR Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireOnboardedAction.mockResolvedValue({
      profile: { id: "user-1", role: "client", fullName: "Client One" },
    });
  });

  it("throws NotFoundError when trying to mark another user's notification read (IDOR)", async () => {
    mockReturning.mockResolvedValue([]);

    await expect(
      markNotificationRead("user-1", "11111111-1111-4111-8111-111111111111")
    ).rejects.toThrow(NotFoundError);
  });

  it("marks caller-owned notification read with timestamp", async () => {
    mockReturning.mockResolvedValue([
      { id: "11111111-1111-4111-8111-111111111111" },
    ]);

    const res = await markNotificationRead(
      "user-1",
      "11111111-1111-4111-8111-111111111111"
    );

    expect(res.id).toBe("11111111-1111-4111-8111-111111111111");
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({ isRead: true })
    );
  });

  it("validates UUID on markNotificationReadAction", async () => {
    const res = await markNotificationReadAction("not-a-uuid");
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("marks all unread notifications read for authenticated user", async () => {
    mockReturning.mockResolvedValue([{ id: "n1" }, { id: "n2" }]);

    const direct = await markAllNotificationsRead("user-1");
    expect(direct.markedCount).toBe(2);

    const actionRes = await markAllNotificationsReadAction();
    expect(actionRes.success).toBe(true);
    if (actionRes.success) {
      expect(actionRes.data.markedCount).toBe(2);
    }
  });
});
