import { Container, getContainer } from "@cloudflare/containers";

type Env = {
  DAILYSHOP: DurableObjectNamespace<DailyShop>;
  CATALOG_SOURCE?: "demo" | "mongodb";
  DATABASE_URL?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
};

export class DailyShop extends Container<Env> {
  defaultPort = 3000;
  sleepAfter = "5m";
  envVars = {
    CATALOG_SOURCE: this.env.CATALOG_SOURCE ?? (this.env.DATABASE_URL ? "mongodb" : "demo"),
    DATABASE_URL: this.env.DATABASE_URL ?? "",
    ADMIN_USERNAME: this.env.ADMIN_USERNAME ?? "",
    ADMIN_PASSWORD: this.env.ADMIN_PASSWORD ?? "",
  };
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.delete("cf-container-target-port");
    headers.set("x-forwarded-host", url.host);
    headers.set("x-forwarded-proto", url.protocol.slice(0, -1));

    const container = getContainer(env.DAILYSHOP, "storefront");
    return container.fetch(new Request(request, { headers, redirect: "manual" }));
  },
} satisfies ExportedHandler<Env>;
