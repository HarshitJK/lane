import { test, expect } from "@playwright/test";
for (const width of [1440, 820, 375])
  test("workflow " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 900 });
    const check = async () => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.getByLabel("Toggle dark mode").click();
      await page.waitForTimeout(200);
    };
    await page.goto("/staff/analytics");
    await expect(page).toHaveURL(/login/);
    await check();
    await page.getByText("Sign in", { exact: true }).click();
    await expect(page.locator(":invalid").first()).toBeVisible();
    await page.locator("[name=username]").fill("test");
    await page.keyboard.press("Tab");
    await page.keyboard.type("sample");
    await page.getByLabel("Show password").click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("article")).toHaveCount(6, { timeout: 12000 });
    await check();
    if (width === 1440)
      await page.screenshot({ path: "test-results/staff.png" });
    const action = async (name: string) => {
      await page.getByRole("button", { name, exact: true }).first().click();
      if (name === "Reassign") {
        await page.locator("dialog select").selectOption({ index: 1 });
        await page.getByText("Continue", { exact: true }).click();
      }
      await page.getByText("Confirm", { exact: true }).click();
      await expect(page.locator("dialog")).not.toBeVisible();
      await page.waitForTimeout(250);
    };
    await action("Complete billing");
    await action("Start billing");
    await action("Open counter");
    await action("Close counter");
    await action("Correct quantity");
    await action("Mark departure");
    await page.getByLabel("Search visits").fill("V-1042");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByLabel("Search visits").clear();
    for (const name of [
      "All available",
      "All occupied",
      "Later start finishes first",
      "Multiple waiting",
      "Low confidence",
      "Departure",
      "Interruption",
      "Counter closure",
    ]) {
      await page.getByLabel("Scenario").selectOption(name);
      await page.waitForTimeout(240);
      if (name === "Interruption")
        await expect(page.getByRole("alert")).toBeVisible();
    }
    await action("Reassign");
    await page.getByLabel("Toggle navigation").click();
    await page.getByLabel("Toggle navigation").click();
    await page.getByText("Analytics", { exact: true }).click();
    await expect(page.locator(".recharts-surface").first()).toBeVisible();
    await check();
    await page.getByLabel("Counter", { exact: true }).selectOption("02");
    await expect(page.getByText("No measurements available")).toHaveCount(2);
    await page.locator("summary").click();
    await page.getByText("Sign out").click();
    await expect(page).toHaveURL(/login/);
    await page.goto("/display");
    await expect(page.getByText("Please step forward")).toBeVisible();
    for (const [value, title] of Object.entries({
      detecting: "Detecting customer",
      processing: "Finding",
      waiting: "Please wait",
      assigned: "Proceed",
      camera: "Camera unavailable",
      unavailable: "Please ask",
    })) {
      await page.getByLabel("Display state").selectOption(value);
      await expect(page.locator("h1")).toContainText(title);
      if (value === "assigned") {
        await expect(page.locator("section strong")).toHaveText("02");
        await check();
      }
    }
    expect(errors).toEqual([]);
  });
test("public production channel reconnect and recovery", async ({ page }) => {
  let opens = 0,
    reads = 0,
    sequence = 1;
  await page.route("**/api/**", async (r) => {
    expect(new URL(r.request().url()).pathname).toBe("/api/v1/display");
    reads++;
    await r.fulfill({
      json: {
        sequence,
        clearedThrough: sequence - 1,
        state: sequence === 1 ? "ready" : "assigned",
        counter: "02",
      },
    });
  });
  await page.routeWebSocket("**/ws/display", (ws) => {
    opens++;
    if (opens === 1)
      setTimeout(() => {
        sequence = 2;
        ws.close();
      }, 600);
    else
      setTimeout(() => {
        for (const sequence of [2, 2, 1]) ws.send(JSON.stringify({ sequence }));
      }, 150);
  });
  await page.goto("http://127.0.0.1:4181/display");
  await expect(page.locator("h1")).toContainText("Please step forward");
  await expect(page.locator("section strong")).toHaveText("02");
  await page.waitForTimeout(500);
  expect(opens).toBe(2);
  expect(reads).toBeLessThanOrEqual(4);
  await expect(page.locator("body")).not.toContainText(
    /V-|Simulation|billing|workload/,
  );
});
test("staff session, staff notice, date filter and expiry", async ({
  page,
}) => {
  let seq = 1,
    expired = false,
    send = () => {},
    filtered = false;
  await page.routeWebSocket("**/ws/staff", (ws) => {
    send = () => ws.send(JSON.stringify({ sequence: ++seq }));
  });
  await page.route("**/api/v1/**", async (r) => {
    const url = new URL(r.request().url());
    if (expired) return r.fulfill({ status: 401 });
    if (url.pathname.endsWith("session"))
      return r.fulfill({ json: { name: "Test operator" } });
    if (url.pathname.endsWith("analytics")) {
      filtered = url.searchParams.get("date") === "2026-12-25";
      return r.fulfill({
        json: {
          simulated: true,
          dates: ["2026-12-25"],
          counters: [],
          average: filtered ? 67 : 0,
          p95: null,
          checkout: null,
          utilisation: null,
          billingAccuracy: null,
          productAccuracy: null,
          served: [],
          work: [],
          optimised: 50,
          shortest: 50,
        },
      });
    }
    return r.fulfill({
      json: {
        sequence: seq,
        served: seq + 100,
        counters: [],
        visits: [],
        camera: null,
      },
    });
  });
  await page.goto("http://127.0.0.1:4181/staff");
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  send();
  await expect(page.getByText("102")).toBeVisible();
  await page.getByText("Analytics", { exact: true }).click();
  await expect(page.locator(".comparison .recharts-bar-rectangle")).toHaveCount(
    2,
  );
  await page.getByLabel("Date").selectOption("2026-12-25");
  await expect(page.getByText("1m 07s")).toBeVisible();
  expect(filtered).toBeTruthy();
  expired = true;
  send();
  await expect(page).toHaveURL(/login/);
});

test("reduced motion and feed selection", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.addInitScript(() => {
    sessionStorage.demo = "1";
  });
  await page.goto("/display");
  await expect(page.locator("h1")).toHaveText("Please step forward");
  await expect(page.locator(".blur-text")).toHaveCount(0);
  await page.getByLabel("Display state").selectOption("assigned");
  await expect(page.locator("section strong")).toBeVisible();
  await page.goto("/staff");
  await page.getByRole("option", { name: /V-1042/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: "Analytics" }).click();
  await expect(page.locator(".comparison")).toBeVisible();
});
