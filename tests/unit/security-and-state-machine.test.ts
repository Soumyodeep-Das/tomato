import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectImageSignature,
  verifyDocumentPayload,
} from "@/lib/file-signatures";
import { ForbiddenError, UnauthenticatedError } from "@/server/errors";

const { mockGetUser, mockProfileRows } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockProfileRows: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    storage: {
      from: () => ({
        createSignedUrl: vi
          .fn()
          .mockResolvedValue({ data: { signedUrl: "https://example.com/signed" }, error: null }),
      }),
    },
  }),
}));

vi.mock("@/server/db", () => ({
  getDb: () => ({
    select: vi.fn(() => {
      const builder: Record<string, unknown> = {};
      const terminal = Promise.resolve(mockProfileRows);
      builder.from = vi.fn(() => builder);
      builder.innerJoin = vi.fn(() => builder);
      builder.where = vi.fn(() => builder);
      builder.limit = vi.fn(() => terminal);
      builder.then = terminal.then.bind(terminal);
      return builder;
    }),
  }),
}));

import { GET as downloadDeliverableFile } from "@/app/api/deliverables/[deliverableId]/files/[fileId]/route";
import {
  requireActionAuth,
  requireOnboardedAction,
} from "@/server/auth";

describe("Stage 17: Security Matrix, Auth Guards & Upload Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfileRows.length = 0;
  });

  it("rejects unauthenticated callers in requireActionAuth", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(requireActionAuth()).rejects.toThrow(UnauthenticatedError);
  });

  it("rejects callers who have not completed onboarding", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "auth-1" } },
      error: null,
    });
    mockProfileRows.push({
      id: "prof-1",
      supabaseUserId: "auth-1",
      email: "user@tomato.dev",
      fullName: "Incomplete User",
      role: "client",
      avatarPath: null,
      onboardingCompleted: false,
    });

    await expect(requireOnboardedAction("client")).rejects.toThrow(
      ForbiddenError
    );
  });

  it("enforces strict role boundaries between clients and freelancers", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "auth-freelancer" } },
      error: null,
    });
    mockProfileRows.push({
      id: "prof-fl",
      supabaseUserId: "auth-freelancer",
      email: "fl@tomato.dev",
      fullName: "Bob Freelancer",
      role: "freelancer",
      avatarPath: null,
      onboardingCompleted: true,
    });

    await expect(requireOnboardedAction("client")).rejects.toThrow(
      ForbiddenError
    );
  });

  it("rejects spoofed PDFs and executables via magic-byte inspection", () => {
    const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    expect(verifyDocumentPayload("application/pdf", validPdf).valid).toBe(true);

    const htmlPayload = new TextEncoder().encode("<script>alert(1)</script>");
    expect(verifyDocumentPayload("application/pdf", htmlPayload).valid).toBe(false);

    const mzHeader = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    expect(detectImageSignature(mzHeader)).toBeNull();

    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(detectImageSignature(validPng)).toBe("image/png");
  });

  it("denies private deliverable downloads to unauthenticated callers (401)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const res = await downloadDeliverableFile(
      new Request("http://localhost:3000/api/deliverables/d/files/f"),
      {
        params: Promise.resolve({
          deliverableId: "11111111-1111-4111-8111-111111111111",
          fileId: "22222222-2222-4222-8222-222222222222",
        }),
      }
    );

    expect(res.status).toBe(401);
  });
});
