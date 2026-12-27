import { AsyncLocalStorage } from "node:async_hooks";
import type { MongoClient } from "mongodb";

type MongoRequest = { client?: MongoClient };

// The Worker entry point and the Next.js handler are bundled separately.
const runtime = globalThis as typeof globalThis & { dailyShopMongoRequest?: AsyncLocalStorage<MongoRequest> };
export const mongoRequest = runtime.dailyShopMongoRequest ??= new AsyncLocalStorage<MongoRequest>();
