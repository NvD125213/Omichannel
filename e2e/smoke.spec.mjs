// Chạy: cd e2e && npm i && E2E_TOKEN=<jwt> npx playwright test
// Chỉ đọc. Không kéo thả hay lưu để không đổi dữ liệu.
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  test.skip(!process.env.E2E_TOKEN, "Cần E2E_TOKEN");
  await context.addCookies([
    { name: "access_token", value: process.env.E2E_TOKEN, url: baseURL },
  ]);
});

const PAGES = ["/dashboard", "/tickets", "/customers", "/call-logs", "/reports", "/settings", "/ai/dashboard"];

for (const path of PAGES) {
  test(`${path} mở được và không lỗi`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page).not.toHaveURL(/sign-in/);
    expect(errors).toEqual([]);
  });
}

test("Kanban vừa màn hình và tải 100 ticket", async ({ page }) => {
  const request = page.waitForRequest(/\/tickets\?.*page_size=100/);
  await page.goto("/tickets", { waitUntil: "networkidle" });
  await request;
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - innerHeight,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Chip bộ lọc gỡ được", async ({ page }) => {
  await page.goto("/tickets?status=open", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Bỏ lọc/ }).first().click();
  await expect(page).not.toHaveURL(/status=open/);
});

test("Trang chưa có hướng dẫn dữ liệu mẫu ở AI Dashboard", async ({ page }) => {
  await page.goto("/ai/dashboard", { waitUntil: "networkidle" });
  await expect(page.getByText("dữ liệu mẫu")).toHaveCount(0);
});
