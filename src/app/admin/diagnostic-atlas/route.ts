import { resolveSrv } from "node:dns/promises";
import { createConnection } from "node:net";
import { connect } from "node:tls";
import { hasAdminSession } from "@/admin/access";
import { getMongoDb } from "@/data/mongo";
import { mongoRequest } from "@/data/mongo-request";

const responseHeaders = { "Cache-Control": "private, no-store" };
const atlasDomain = /(?:^|\.)mongodb\.net$/i;
const socketTimeoutMs = 4000;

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
  const mongo = await probe(() => getMongoDb().collection("Market").findOne({}, { projection: { _id: 1 }, maxTimeMS: 4000 }));
  return Response.json({
    dns: { ok: true, members: records.length }, tcp, tls, nativeTls, upgradedTls, mongo,
    mongoTlsUpgrades: scope?.mongoTlsUpgrades ?? 0,
  }, { headers: responseHeaders });
}
