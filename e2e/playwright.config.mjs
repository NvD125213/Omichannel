import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 45000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "https://devomnichannelcgv.telesip.vn",
    locale: "vi-VN",
    viewport: { width: 1440, height: 900 },
  },
});
