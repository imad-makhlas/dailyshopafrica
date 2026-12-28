import type { ExecutionContext } from "@cloudflare/workers-types";
import { connect } from "cloudflare:sockets";
// @ts-expect-error OpenNext generates this module during build.
import next from "../.open-next/worker.js";
import { mongoRequest, type MongoRequest } from "../src/data/mongo-request";
import { connectAtlasTls } from "./atlas-tls";

Object.defineProperty(globalThis, Symbol.for("dailyshop.mongodb.connectAtlasTls"), { value: connectAtlasTls });

const probeNativeTls: NonNullable<MongoRequest["probeNativeTls"]> = async (hostname, port, upgrade, exchange) => {
  let socket = connect({ hostname, port }, { secureTransport: upgrade ? "starttls" : "on", allowHalfOpen: false });
  void socket.closed.catch(() => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Connection timeout")), 4000);
  });

  try {
    await Promise.race([socket.opened, deadline]);
    if (upgrade) {
      socket = socket.startTls();
      void socket.closed.catch(() => undefined);
      await Promise.race([socket.opened, deadline]);
    }
    if (exchange) await Promise.race([exchange(socket), deadline]);
  } finally {
    clearTimeout(timer);
    void socket.close().catch(() => undefined);
  }
};

const worker = {
  fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    const scope: MongoRequest = { probeNativeTls };
    const close = async () => scope.client?.close();
    return mongoRequest.run(scope, async () => {
      try {
        const response: Response = await next.fetch(request, env, ctx);
        if (!response.body) {
          ctx.waitUntil(close());
          return response;
        }
        // Next.js can still query MongoDB while streaming server components.
        const stream = new TransformStream<Uint8Array, Uint8Array>();
        ctx.waitUntil(response.body.pipeTo(stream.writable).then(close, close));
        return new Response(stream.readable, response);
      } catch (error) {
        ctx.waitUntil(close());
        throw error;
      }
    });
  },
};

export default worker;
