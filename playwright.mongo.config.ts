import { defineConfig } from "@playwright/test";
import storefrontConfig from "./playwright.config";

const url = process.env.MONGO_TEST_URL;
const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
if (!url || !new URL(url).pathname.endsWith("_test") || !username || !password || password.length < 24) {
  throw new Error("Set MONGO_TEST_URL to a seeded database ending in _test, and configure the test admin credentials.");
}

export default defineConfig({
  ...storefrontConfig,
  testIgnore: [],
  testMatch: "**/*.mongo.spec.ts",
  use: { ...storefrontConfig.use, baseURL: "http://127.0.0.1:3101", httpCredentials: { username, password } },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3101",
    url: "http://127.0.0.1:3101/ci",
    env: { CATALOG_SOURCE: "mongodb", DATABASE_URL: url, ADMIN_USERNAME: username, ADMIN_PASSWORD: password },
    timeout: 120_000,
  },
});
