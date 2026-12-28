import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapPaths } from "@/data/storefront";
import { siteOrigin } from "@/domain/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return (await getSitemapPaths()).map((path) => ({ url: new URL(path, siteOrigin).href }));
}
