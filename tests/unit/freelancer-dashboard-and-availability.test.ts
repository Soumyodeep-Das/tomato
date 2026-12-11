import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireOnboardedAction = vi.fn();
const mockUpdateWhere = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/server/auth", () => ({
  requireOnboardedAction: (...args: unknown[]) =>
    mockRequireOnboardedAction(...args),
}));

vi.mock("@/server/db", () => ({
  getDb: () => ({
    update: () => ({
      set: () => ({
        where: mockUpdateWhere,
      }),
    }),
  }),
}));

import { ForbiddenError } from "@/server/errors";
import { updateAvailabilityAction } from "@/server/actions/availability";

describe("freelancer availability action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-freelancer users with FORBIDDEN", async () => {
    mockRequireOnboardedAction.mockRejectedValue(
      new ForbiddenError("This action is restricted to freelancer accounts.")
    );

    const res = await updateAvailabilityAction("busy");
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.code).toBe("FORBIDDEN");
    }
    expect(mockUpdateWhere).not.toHaveBeenCalled();
  });

  it("updates availability for authenticated freelancer", async () => {
    mockRequireOnboardedAction.mockResolvedValue({
      profile: { id: "free-1", role: "freelancer" },
    });
    mockUpdateWhere.mockResolvedValue(undefined);

    const res = await updateAvailabilityAction("busy");
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.availabilityStatus).toBe("busy");
    }
    expect(mockUpdateWhere).toHaveBeenCalledTimes(1);
  });
});
