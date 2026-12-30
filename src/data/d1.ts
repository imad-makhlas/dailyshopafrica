import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";

function catalogBinding() {
  try {
    return (getCloudflareContext().env as CloudflareEnv & { DB?: D1Database }).DB;
  } catch {
    return undefined;
  }
}

export function usesD1() {
  return Boolean(catalogBinding());
}

export function localDemoEnabled() {
  return process.env.NODE_ENV === "development" && !usesD1();
}

export function getD1() {
  const db = catalogBinding();
  if (!db) throw new Error("The D1 catalogue binding DB is missing.");
  return db;
}
