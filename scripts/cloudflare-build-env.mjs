import { accessSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// OpenNext copies local dotenv values into this module. Workers receive them as runtime bindings.
const environmentModule = new URL("../.open-next/cloudflare/next-env.mjs", import.meta.url);
accessSync(environmentModule);
writeFileSync(environmentModule, "export const production = {}, development = {}, test = {};\n");

const output = fileURLToPath(new URL("../.open-next", import.meta.url));
for (const entry of readdirSync(output, { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && /^\.env(?:\.|$)/.test(entry.name)) {
    unlinkSync(join(entry.parentPath, entry.name));
  }
}
