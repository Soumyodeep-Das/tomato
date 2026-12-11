import { describe, expect, it } from "vitest";
import { formatBudgetRange, formatCents, formatDate } from "@/lib/format";

describe("formatting utilities", () => {
  it("formats whole dollar cents without trailing decimals by default", () => {
    expect(formatCents(480000)).toBe("$4,800");
  });

  it("formats fractional cents with two decimals", () => {
    expect(formatCents(12550)).toBe("$125.50");
  });

  it("formats fixed and hourly budget ranges", () => {
    expect(formatBudgetRange(380000, 520000, "fixed")).toBe("$3,800 – $5,200");
    expect(formatBudgetRange(8500, 12000, "hourly")).toBe("$85 – $120/hr");
    expect(formatBudgetRange(100000, 100000, "fixed")).toBe("$1,000");
  });

  it("formats ISO dates cleanly", () => {
    expect(formatDate("2026-12-11T00:00:00.000Z")).toBe("Dec 11, 2026");
  });
});
