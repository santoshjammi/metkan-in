import { expect, test } from "@playwright/test";

/**
 * The trainee journey, at both viewports the config runs (desktop + Pixel 7).
 *
 * These assert behaviour a real visitor depends on: the page is reachable from
 * ordinary navigation, the form can be completed with what a person actually
 * has to hand (a name and a phone number), a successful submission lands on a
 * confirmation carrying a reference, and a missing consent is refused inline
 * without losing what was typed.
 */

test("admissions page is reachable and states the offer", async ({ page }) => {
  await page.goto("/admissions");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("14 booths");
  await expect(page.locator("#admissions-form")).toBeVisible();
  /* No horizontal scroll at 390px or 1440px. */
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(overflow).toBe(false);
});

test("a visitor can request a trade test and receives a reference", async ({ page }) => {
  await page.goto("/admissions");

  const form = page.locator("#admissions-form");
  await expect(form).toBeVisible();
  await form.locator("#fullName").fill("Ravi Kumar");
  await form.locator("#phone").fill("9876543210");
  await form.locator("#trade").selectOption("pipe-welding");
  await form.locator("#experience").selectOption("1-3");
  await form.locator("#consent").check();

  /* The render-delay trap rejects anything submitted inside 2.5s. */
  await page.waitForTimeout(2800);

  await form.getByRole("button", { name: /request my trade test/i }).click();

  await page.waitForURL(/\/admissions\/thank-you\?ref=MITT-\d{6}-[A-Z2-7]{6}/, {
    timeout: 20_000,
  });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("requested");
});

test("consent is required, and the typed values survive the refusal", async ({ page }) => {
  await page.goto("/admissions");

  const form = page.locator("#admissions-form");
  await expect(form).toBeVisible();
  await form.locator("#fullName").fill("Ravi Kumar");
  await form.locator("#phone").fill("9876543210");
  await form.locator("#trade").selectOption("not-sure");

  await form.getByRole("button", { name: /request my trade test/i }).click();

  await expect(page.getByText(/confirm we may contact you/i).first()).toBeVisible();
  await expect(form.locator("#fullName")).toHaveValue("Ravi Kumar");
  await expect(page).not.toHaveURL(/thank-you/);
});
