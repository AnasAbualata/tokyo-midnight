import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 120000,
  use: {
    baseURL: "http://localhost:5178",
    viewport: { width: 1280, height: 720 },
    channel: process.env.PW_CHANNEL || "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run dev -- --port 5178 --strictPort",
    url: "http://localhost:5178",
    reuseExistingServer: true,
    timeout: 40000,
  },
});
