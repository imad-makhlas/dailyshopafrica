import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig(),
  buildCommand: "npm run build -- --webpack && node scripts/patch-mongodb-worker.mjs",
};

export default config;
