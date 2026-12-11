import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRoleNavItems } from "@/lib/navigation";

const mockCreateUser = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    auth: {
      admin: {
        createUser: mockCreateUser,
      },
    },
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
    },
  }),
}));

import { registerAction } from "@/server/actions/auth";

describe("role navigation & direct email/password signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("provides separate navigation routes for client and freelancer roles", () => {
    const clientItems = getRoleNavItems("client", "p-1").map((i) => i.href);
    const freelancerItems = getRoleNavItems("freelancer", "p-2").map(
      (i) => i.href
    );

    expect(clientItems).toContain("/client/dashboard");
    expect(clientItems).toContain("/client/all-projects");
    expect(clientItems).not.toContain("/freelancer/dashboard");
    expect(clientItems).not.toContain("/freelancer/all-projects");

    expect(freelancerItems).toContain("/freelancer/dashboard");
    expect(freelancerItems).toContain("/freelancer/all-projects");
    expect(freelancerItems).toContain("/freelancers/p-2");
    expect(freelancerItems).not.toContain("/client/dashboard");
    expect(freelancerItems).not.toContain("/client/all-projects");
  });

  it("creates auto-confirmed user without verification email and signs in", async () => {
    mockCreateUser.mockResolvedValue({ data: { user: { id: "u-1" } }, error: null });
    mockSignInWithPassword.mockResolvedValue({ data: { session: {} }, error: null });

    const fd = new FormData();
    fd.set("email", "newuser@tomato.dev");
    fd.set("password", "Password123");
    fd.set("confirmPassword", "Password123");

    await expect(
      registerAction({ status: "idle" }, fd)
    ).rejects.toThrow("NEXT_REDIRECT:/onboarding");

    expect(mockCreateUser).toHaveBeenCalledWith({
      email: "newuser@tomato.dev",
      password: "Password123",
      email_confirm: true,
    });
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "newuser@tomato.dev",
      password: "Password123",
    });
  });

  it("returns friendly error on duplicate email during signup", async () => {
    mockCreateUser.mockResolvedValue({
      data: { user: null },
      error: { message: "A user with this email address has already been registered" },
    });

    const fd = new FormData();
    fd.set("email", "existing@tomato.dev");
    fd.set("password", "Password123");
    fd.set("confirmPassword", "Password123");

    const res = await registerAction({ status: "idle" }, fd);
    expect(res.status).toBe("error");
    expect(res.message).toMatch(/already exists/i);
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });
});
