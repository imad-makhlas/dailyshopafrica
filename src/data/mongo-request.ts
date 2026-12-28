import type { Socket } from "@cloudflare/workers-types";
import { AsyncLocalStorage } from "node:async_hooks";
import type { MongoClient } from "mongodb";

type NativeTlsExchange = (streams: Pick<Socket, "readable" | "writable">) => Promise<void>;

export type MongoRequest = {
  client?: MongoClient;
  mongoTlsUpgrades?: number;
  probeNativeTls?: (hostname: string, port: number, upgrade: boolean, exchange?: NativeTlsExchange) => Promise<void>;
};

// The Worker entry point and the Next.js handler are bundled separately.
const runtime = globalThis as typeof globalThis & { dailyShopMongoRequest?: AsyncLocalStorage<MongoRequest> };
export const mongoRequest = runtime.dailyShopMongoRequest ??= new AsyncLocalStorage<MongoRequest>();
