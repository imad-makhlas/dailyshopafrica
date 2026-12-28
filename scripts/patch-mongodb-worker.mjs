import { readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

// Change only the traced copy shipped in the Cloudflare build, never node_modules.
const standalone = realpathSync(".next/standalone");
const driverFile = realpathSync(resolve(standalone, "node_modules/mongodb/lib/cmap/connect.js"));
const relativeFile = relative(standalone, driverFile);
if (isAbsolute(relativeFile) || relativeFile.startsWith(`..${sep}`)) {
  throw new Error("Expected the MongoDB driver inside the Next.js standalone build.");
}

const driver = readFileSync(driverFile, "utf8");
const original = "const tlsSocket = tls.connect(parseSslOptions(options));";
if (driver.split(original).length !== 2) {
  throw new Error("MongoDB TLS code changed. Review the Cloudflare socket adaptation.");
}

const replacement = [
  "const tlsOptions = parseSslOptions(options);",
  'const connectAtlasTls = globalThis[Symbol.for("dailyshop.mongodb.connectAtlasTls")];',
  "const tlsSocket = connectAtlasTls?.(tlsOptions) ?? tls.connect(tlsOptions);",
].join("\n        ");
const patchedFile = `${driverFile}.dailyshop-${process.pid}`;
writeFileSync(patchedFile, driver.replace(original, replacement), { flag: "wx" });
renameSync(patchedFile, driverFile);
