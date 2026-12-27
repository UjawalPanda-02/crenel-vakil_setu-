import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3123";
export default defineConfig({
  testDir: "tests",
  reporter: process.env.GITHUB_ACTIONS ? [["github"], ["list"]] : "list",
  timeout: 60000,
  workers: 2,
  forbidOnly: true,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: { command: "npm run start -- -H 127.0.0.1 -p 3123", url: baseURL },
  projects: (["chromium", "firefox", "webkit"] as const).map((browserName) => ({
    name: browserName,
    use: {
      browserName,
      launchOptions:
        browserName === "chromium"
          ? { executablePath: process.env.CHROMIUM_PATH }
          : {},
    },
  })),
});
