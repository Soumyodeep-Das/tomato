import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";

const VALID_PUBLIC_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

const VALID_SERVER_ENV = {
  ...VALID_PUBLIC_ENV,
  DATABASE_URL: "postgresql://user:pass@ep-test.neon.tech/tomato?sslmode=require",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key",
};

describe("environment configuration validation", () => {
  it("parses valid public env and defaults NEXT_PUBLIC_APP_URL when omitted", () => {
    const parsed = parsePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: VALID_PUBLIC_ENV.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_PUBLIC_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });

    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe(
      "https://example.supabase.co"
    );
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("rejects invalid NEXT_PUBLIC_SUPABASE_URL", () => {
    expect(() =>
      parsePublicEnv({
        ...VALID_PUBLIC_ENV,
        NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
      })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("parses valid server env", () => {
    const parsed = parseServerEnv(VALID_SERVER_ENV);
    expect(parsed.DATABASE_URL).toContain("postgresql://");
    expect(parsed.SUPABASE_SERVICE_ROLE_KEY).toBe("sb_secret_test_key");
  });

  it("rejects non-postgres DATABASE_URL", () => {
    expect(() =>
      parseServerEnv({
        ...VALID_SERVER_ENV,
        DATABASE_URL: "mysql://localhost:3306/tomato",
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("rejects missing SUPABASE_SERVICE_ROLE_KEY", () => {
    expect(() =>
      parseServerEnv({
        ...VALID_SERVER_ENV,
        SUPABASE_SERVICE_ROLE_KEY: "",
      })
    ).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });
});
