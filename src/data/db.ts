import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { dailyShopPrisma?: PrismaClient };

export function getDb() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for the MongoDB catalog.");
  globalForPrisma.dailyShopPrisma ??= new PrismaClient();
  return globalForPrisma.dailyShopPrisma;
}

export function usesMongo() {
  return process.env.CATALOG_SOURCE === "mongodb";
}
