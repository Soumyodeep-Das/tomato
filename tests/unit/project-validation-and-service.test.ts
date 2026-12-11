import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyDocumentPayload } from "@/lib/file-signatures";
import { projectInputSchema } from "@/lib/validations/project";
import { ForbiddenError, InvalidStateTransitionError } from "@/server/errors";

const mockGetDb = vi.fn();
vi.mock("@/server/db", () => ({
  getDb: () => mockGetDb(),
}));

import { closeProject, updateProject } from "@/server/services/project-service";

const CAT_ID = "11111111-1111-4111-8111-111111111111";
const SKILL_ID = "22222222-2222-4222-8222-222222222222";

const VALID_PROJECT_PAYLOAD = {
  title: "Next.js Billing & Milestone Portal",
  description:
    "Build an end-to-end milestone portal with server-side validation and strict role isolation.",
  categoryId: CAT_ID,
  skillIds: [SKILL_ID],
  budgetType: "fixed" as const,
  budgetMinCents: "1500",
  budgetMaxCents: "3000",
  deadline: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
  expectedDurationDays: "21",
  intent: "open" as const,
  attachments: [],
};

function makeLockedProjectTx(projectRow: {
  id: string;
  clientId: string;
  status: string;
  title: string;
}) {
  return {
    transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        select: () => ({
          from: () => ({
            where: () => ({
              for: () => ({
                limit: async () => [projectRow],
              }),
            }),
          }),
        }),
      }),
  };
}

describe("project validation, document signatures & ownership guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates project input and converts dollar budgets to cents", () => {
    const parsed = projectInputSchema.safeParse(VALID_PROJECT_PAYLOAD);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.budgetMinCents).toBe(150000);
      expect(parsed.data.budgetMaxCents).toBe(300000);
    }
  });

  it("rejects max budget lower than min budget", () => {
    const parsed = projectInputSchema.safeParse({
      ...VALID_PROJECT_PAYLOAD,
      budgetMinCents: "3000",
      budgetMaxCents: "1500",
    });
    expect(parsed.success).toBe(false);
  });

  it("verifies PDF and ZIP/DOCX magic bytes and rejects spoofed files", () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]); // PK..
    const fakePdf = new TextEncoder().encode("<html>bad</html>");

    expect(verifyDocumentPayload("application/pdf", pdfBytes).valid).toBe(true);
    expect(verifyDocumentPayload("application/zip", zipBytes).valid).toBe(true);
    expect(verifyDocumentPayload("application/pdf", fakePdf).valid).toBe(false);
  });

  it("forbids non-owner from updating or closing a project", async () => {
    mockGetDb.mockReturnValue(
      makeLockedProjectTx({
        id: "proj-1",
        clientId: "owner-1",
        status: "open",
        title: "Sample",
      })
    );

    const parsed = projectInputSchema.parse(VALID_PROJECT_PAYLOAD);

    await expect(
      updateProject("attacker-2", "proj-1", parsed)
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(closeProject("attacker-2", "proj-1")).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  it("blocks editing or closing an in_progress project", async () => {
    mockGetDb.mockReturnValue(
      makeLockedProjectTx({
        id: "proj-1",
        clientId: "owner-1",
        status: "in_progress",
        title: "Active Project",
      })
    );

    const parsed = projectInputSchema.parse(VALID_PROJECT_PAYLOAD);

    await expect(
      updateProject("owner-1", "proj-1", parsed)
    ).rejects.toBeInstanceOf(InvalidStateTransitionError);

    await expect(closeProject("owner-1", "proj-1")).rejects.toBeInstanceOf(
      InvalidStateTransitionError
    );
  });
});
