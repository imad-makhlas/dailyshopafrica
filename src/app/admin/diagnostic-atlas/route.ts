import { resolveSrv } from "node:dns/promises";
import { createConnection } from "node:net";
import { connect } from "node:tls";
import { BSON } from "mongodb";
import { hasAdminSession } from "@/admin/access";
import { getMongoDb } from "@/data/mongo";
import { mongoRequest, type MongoRequest } from "@/data/mongo-request";

const responseHeaders = { "Cache-Control": "private, no-store" };
const atlasDomain = /(?:^|\.)mongodb\.net$/i;
const socketTimeoutMs = 4000;
const mongoMessageHeaderBytes = 16;
const mongoMessageOpcode = 2013;
const helloRequestId = 1;

const connectionSignals = [
  [/proxy request failed|cannot connect to the specified address/i, "socket-proxy-rejected"],
  [/blocked|forbidden/i, "address-rejected"],
  [/certificate|self.signed|hostname mismatch/i, "certificate"],
  [/handshake|\b(?:tls|ssl)\b/i, "tls"],
  [/could not resolve|lookup|\bdns\b|enotfound/i, "dns"],
  [/time.?out|timed out/i, "timeout"],
  [/refused|reset|closed|disconnected/i, "socket"],
  [/authentication failed|bad auth/i, "authentication"],
  [/not authorized|unauthorized/i, "authorization"],
] as const;

function errorDetails(error: unknown) {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  const detail = error instanceof Error ? error.message : "";
  return {
    error: error instanceof Error ? error.constructor.name : "Unknown",
    code: typeof code === "number" || (typeof code === "string" && /^[A-Z_0-9]{1,50}$/.test(code)) ? code : undefined,
    signals: connectionSignals.filter(([pattern]) => pattern.test(detail)).map(([, label]) => label),
  };
}

async function probe(operation: () => Promise<unknown>) {
  const start = Date.now();
  try {
    await operation();
    return { ok: true, ms: Date.now() - start };
  } catch (error) {
    return { ok: false, ms: Date.now() - start, ...errorDetails(error) };
  }
}

function connectToMember(host: string, port: number, secure: boolean) {
  return new Promise<void>((resolve, reject) => {
    const options = { host, port, family: 4, autoSelectFamily: false };
    const socket = secure ? connect({ ...options, servername: host }) : createConnection(options);
    const timeout = setTimeout(() => finish(new Error("Connection timeout")), socketTimeoutMs);

    function finish(error?: Error) {
      clearTimeout(timeout);
      socket.destroy();
      if (error) reject(error);
      else resolve();
    }

    socket.once(secure ? "secureConnect" : "connect", () => finish());
    socket.once("error", finish);
    socket.once("close", () => finish(new Error("Socket closed")));
  });
}

async function probeNativeMongoHello(native: NonNullable<MongoRequest["probeNativeTls"]>, host: string, port: number) {
  let phase: "connect" | "write" | "read" = "connect";
  const result = await probe(() => native(host, port, true, async ({ readable, writable }) => {
    const command = BSON.serialize({ hello: 1, $db: "admin" });
    // OP_MSG has four bytes of flags and one section kind byte before the BSON document.
    const documentOffset = mongoMessageHeaderBytes + 5;
    const request = Buffer.alloc(documentOffset + command.length);
    request.writeInt32LE(request.length);
    request.writeInt32LE(helloRequestId, 4);
    request.writeInt32LE(mongoMessageOpcode, 12);
    request.set(command, documentOffset);

    phase = "write";
    const writer = writable.getWriter();
    try {
      await writer.write(request);
    } finally {
      writer.releaseLock();
    }

    phase = "read";
    const reader = readable.getReader();
    const header = Buffer.alloc(mongoMessageHeaderBytes);
    try {
      let offset = 0;
      while (offset < header.length) {
        const { value, done } = await reader.read();
        if (done) throw new Error("Socket closed before the MongoDB reply");
        const chunk = value.subarray(0, header.length - offset);
        header.set(chunk, offset);
        offset += chunk.length;
      }
    } finally {
      reader.releaseLock();
    }
    if (header.readInt32LE() < documentOffset + 5
      || header.readInt32LE(8) !== helloRequestId || header.readInt32LE(12) !== mongoMessageOpcode) {
      throw new Error("Unexpected MongoDB reply header");
    }
  }));
  return { ...result, phase: result.ok ? "reply" : phase };
}

export async function GET() {
  if (!(await hasAdminSession())) return new Response("Connexion admin requise.", { status: 401, headers: responseHeaders });

  const uri = URL.parse(process.env.DATABASE_URL ?? "");
  if (uri?.protocol !== "mongodb+srv:" || !atlasDomain.test(uri.hostname)) {
    return Response.json({ status: "atlas-srv-required" }, { headers: responseHeaders });
  }

  let records;
  try {
    records = await resolveSrv(`_mongodb._tcp.${uri.hostname}`);
  } catch (error) {
    return Response.json({ dns: { ok: false, ...errorDetails(error) } }, { headers: responseHeaders });
  }

  const member = records.find(({ name, port }) => atlasDomain.test(name) && port === 27017);
  if (!member) return Response.json({ dns: { ok: false, status: "no-atlas-member" } }, { headers: responseHeaders });

  const scope = mongoRequest.getStore();
  const native = scope?.probeNativeTls;
  const [tcp, tls, nativeTls, upgradedTls] = await Promise.all([
    probe(() => connectToMember(member.name, member.port, false)),
    probe(() => connectToMember(member.name, member.port, true)),
    native && probe(() => native(member.name, member.port, false)),
    native && probe(() => native(member.name, member.port, true)),
  ]);
  const nativeMongoHello = native && await probeNativeMongoHello(native, member.name, member.port);
  const mongo = await probe(() => getMongoDb().collection("Market").findOne({}, { projection: { _id: 1 }, maxTimeMS: 4000 }));
  return Response.json({
    dns: { ok: true, members: records.length }, tcp, tls, nativeTls, upgradedTls, nativeMongoHello, mongo,
    mongoTlsUpgrades: scope?.mongoTlsUpgrades ?? 0,
  }, { headers: responseHeaders });
}
