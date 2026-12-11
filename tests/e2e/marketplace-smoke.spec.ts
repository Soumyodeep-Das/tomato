import { expect, test } from "@playwright/test";

test.describe("TOMATO Public & Security Route Smoke Suite", () => {
  test("landing page renders hero illustration, navigation, and landmark structure cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const response = await page.goto("/");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");

    await expect(
      page.getByRole("banner").getByRole("link", { name: /TOMATO/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1 })
    ).toBeVisible();

    const heroSvg = page.locator('img[src="/landing-page-svg.svg"]');
    await expect(heroSvg).toBeVisible();

    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("login and registration pages render accessible form controls", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: /Sign in/i })
    ).toBeVisible();
    await expect(page.getByLabel(/Email/i)).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: /^Password/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true })
    ).toBeVisible();

    await page.goto("/register");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByLabel(/Email/i)).toBeVisible();
    await expect(
      page.locator('button[type="submit"]')
    ).toBeVisible();
  });

  test("unauthenticated visitors are redirected away from protected app routes", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/projects",
      "/freelancer/all-projects",
      "/client/all-projects",
      "/client/dashboard",
      "/freelancer/dashboard",
      "/client/payments",
      "/notifications",
      "/settings/profile",
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("private deliverable download endpoint rejects unauthenticated requests with 401", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/deliverables/11111111-1111-4111-8111-111111111111/files/22222222-2222-4222-8222-222222222222"
    );
    expect(res.status()).toBe(401);
  });

  test("health endpoint loads live Neon status and /projects redirects guests to login", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = (await healthRes.json()) as {
      database?: { connected?: boolean };
    };
    expect(healthJson.database?.connected).toBe(true);

    await page.goto("/projects");
    await expect(page).toHaveURL(/\/login\?next=%2Fprojects/);
    await expect(
      page.getByRole("heading", { name: /Sign in/i })
    ).toBeVisible();

    expect(errors).toEqual([]);
  });
});
