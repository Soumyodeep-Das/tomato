import { describe, expect, it } from "vitest";
import {
  loginSchema,
  registerSchema,
  sanitizeRedirectPath,
} from "@/lib/validations/auth";

describe("auth validation & redirect sanitization", () => {
  it("allows safe relative redirect paths", () => {
    expect(sanitizeRedirectPath("/client/dashboard")).toBe("/client/dashboard");
    expect(sanitizeRedirectPath("/projects/123?tab=proposals")).toBe(
      "/projects/123?tab=proposals"
    );
  });

  it("blocks open-redirect payloads and falls back to /dashboard", () => {
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("")).toBe("/dashboard");
    expect(sanitizeRedirectPath(undefined)).toBe("/dashboard");
  });

  it("validates registration password policy and confirmation match", () => {
    const valid = registerSchema.safeParse({
      email: "  Alex@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("alex@example.com");
    }

    const mismatch = registerSchema.safeParse({
      email: "alex@example.com",
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(mismatch.success).toBe(false);

    const weak = registerSchema.safeParse({
      email: "alex@example.com",
      password: "onlyletters",
      confirmPassword: "onlyletters",
    });
    expect(weak.success).toBe(false);
  });

  it("validates login credentials presence", () => {
    expect(
      loginSchema.safeParse({ email: "bad-email", password: "123" }).success
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "user@tomato.dev", password: "secret" })
        .success
    ).toBe(true);
  });
});
