import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import {
  deliverables,
  milestones,
  proposals,
  simulatedPayments,
} from "@/server/db/schema";
import { SEED_CATEGORIES, SEED_SKILLS } from "@/server/db/seed-data";

describe("Drizzle schema invariants and taxonomy seed data", () => {
  it("defines unique partial indexes on proposals and deliverables", () => {
    const proposalCfg = getTableConfig(proposals);
    const indexNames = proposalCfg.indexes.map((i) => i.config.name);
    expect(indexNames).toContain("uq_proposals_active_freelancer_project");
    expect(indexNames).toContain("uq_proposals_single_accepted_per_project");

    const deliverableCfg = getTableConfig(deliverables);
    const delivIndexNames = deliverableCfg.indexes.map((i) => i.config.name);
    expect(delivIndexNames).toContain(
      "uq_deliverables_one_pending_per_milestone"
    );
  });

  it("enforces milestone and simulated payment integrity checks", () => {
    const milestoneChecks = getTableConfig(milestones).checks.map(
      (c) => c.name
    );
    expect(milestoneChecks).toContain("chk_milestones_no_self_dep");
    expect(milestoneChecks).toContain("chk_milestones_amount_pos");

    const paymentChecks = getTableConfig(simulatedPayments).checks.map(
      (c) => c.name
    );
    expect(paymentChecks).toContain("chk_sim_payments_is_simulated");
    expect(paymentChecks).toContain("chk_sim_payments_amount_pos");
  });

  it("has unique slugs and names across taxonomy seed data", () => {
    const catSlugs = new Set(SEED_CATEGORIES.map((c) => c.slug));
    const catNames = new Set(SEED_CATEGORIES.map((c) => c.name));
    expect(catSlugs.size).toBe(SEED_CATEGORIES.length);
    expect(catNames.size).toBe(SEED_CATEGORIES.length);

    const skillSlugs = new Set(SEED_SKILLS.map((s) => s.slug));
    const skillNames = new Set(SEED_SKILLS.map((s) => s.name));
    expect(skillSlugs.size).toBe(SEED_SKILLS.length);
    expect(skillNames.size).toBe(SEED_SKILLS.length);
  });
});
