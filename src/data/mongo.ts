import "server-only";
import { MongoClient } from "mongodb";
import { mongoRequest } from "./mongo-request";

const globalForMongo = globalThis as typeof globalThis & { dailyShopMongo?: MongoClient };

export function usesMongo() {
  return process.env.CATALOG_SOURCE === "mongodb";
}

export function getMongoDb() {
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error("DATABASE_URL is required for the MongoDB catalog.");
  const scope = mongoRequest.getStore();
  if (scope) {
    scope.client ??= new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 2,
      serverMonitoringMode: "poll",
      autoSelectFamily: false,
      family: 4,
    });
    return scope.client.db();
  }
  globalForMongo.dailyShopMongo ??= new MongoClient(uri);
  return globalForMongo.dailyShopMongo.db();
}
