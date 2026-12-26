import { defineConfig, devices } from "@playwright/test";

// DEMO_BASE_URL runs the suite against a server that is already up, such as a production build.
const PORT = Number(process.env.DEMO_TEST_PORT) || 3000;
const BASE = process.env.DEMO_BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: { baseURL: BASE, trace: "off" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.DEMO_BASE_URL ? undefined : {
    command: `pnpm dev --port ${PORT}`,
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { DEMO_LLM_URL: "" },
  },
});
