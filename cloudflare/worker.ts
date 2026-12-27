import type { ExecutionContext } from "@cloudflare/workers-types";
import type { MongoClient } from "mongodb";
// @ts-expect-error OpenNext generates this module during build.
import next from "../.open-next/worker.js";
import { mongoRequest } from "../src/data/mongo-request";

const worker = {
  fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    const scope: { client?: MongoClient } = {};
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
