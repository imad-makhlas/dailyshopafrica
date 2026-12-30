import { defineConfig } from "@playwright/test";
import storefrontConfig from "./playwright.config";

const username = "dailyshop-d1-test";
const password = "dailyshop-d1-local-test-password";

export default defineConfig({
  ...storefrontConfig,
  testIgnore: [],
  testMatch: "**/*.d1.spec.ts",
  use: { ...storefrontConfig.use, baseURL: "http://127.0.0.1:3101" },
  webServer: {
    command: `npm run preview:cloudflare -- --ip 127.0.0.1 --port 3101 --persist-to .wrangler/d1-test-state --var ADMIN_USERNAME:${username} --var ADMIN_PASSWORD:${password} --var ADCOMBO_LIVE_ENABLED:0 --var ADCOMBO_API_KEY:local-test-fixture`,
    url: "http://127.0.0.1:3101/",
    timeout: 120_000,
  },
});

export const testAdmin = { username, password };
