import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeMilestoneProgressPercent } from "@/server/dal/client-dashboard";

const mockWhere = vi.fn();

function createChainableQueryStub(rows: unknown[] = []) {
  const chain: Record<string, unknown> = {
    from: () => chain,
    innerJoin: () => chain,
    where: (...args: unknown[]) => {
      mockWhere(...args);
      return chain;
    },
    orderBy: () => chain,
    limit: () => chain,
    groupBy: () => chain,
    then: (
      onFulfilled?: (value: unknown[]) => unknown,
      onRejected?: (reason: unknown) => unknown
    ) => Promise.resolve(rows).then(onFulfilled, onRejected),
  };
  return chain;
}

vi.mock("@/server/db", () => ({
  getDb: () => ({
    select: () => createChainableQueryStub([]),
  }),
}));

import { getClientDashboardData } from "@/server/dal/client-dashboard";

describe("client dashboard DAL & helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes milestone completion percentage safely", () => {
    expect(computeMilestoneProgressPercent(0, 0)).toBe(0);
    expect(computeMilestoneProgressPercent(1, 3)).toBe(33);
    expect(computeMilestoneProgressPercent(3, 3)).toBe(100);
    expect(computeMilestoneProgressPercent(5, 4)).toBe(100);
  });

  it("returns zeroed KPIs and empty queues for a new client", async () => {
    const data = await getClientDashboardData("client-profile-1");

    expect(mockWhere).toHaveBeenCalledTimes(5);
    expect(data.kpis).toEqual({
      openProjectsCount: 0,
      inProgressProjectsCount: 0,
      completedProjectsCount: 0,
      pendingProposalsCount: 0,
      pendingDeliverablesCount: 0,
      totalReleasedSimulatedCents: 0,
    });
    expect(data.activeProjects).toEqual([]);
    expect(data.pendingDeliverables).toEqual([]);
    expect(data.pendingProposals).toEqual([]);
    expect(data.upcomingDeadlines).toEqual([]);
  });
});
