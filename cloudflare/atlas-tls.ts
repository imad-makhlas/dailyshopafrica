import type { ReadableStreamDefaultReader, Socket, WritableStreamDefaultWriter } from "@cloudflare/workers-types";
import { connect } from "cloudflare:sockets";
import { Duplex } from "node:stream";
import type { ConnectionOptions } from "node:tls";
import { mongoRequest } from "../src/data/mongo-request";

const supportedOptions = new Set([
  "host", "port", "servername", "rejectUnauthorized",
  "keepAlive", "keepAliveInitialDelay", "noDelay", "family", "autoSelectFamily", "autoSelectFamilyAttemptTimeout",
]);

export function connectAtlasTls(options: ConnectionOptions) {
  const { host, port, servername, rejectUnauthorized } = options;
  const scope = mongoRequest.getStore();
  if (!scope || !host || !/\.mongodb\.net$/i.test(host) || port !== 27017 || servername !== host
    || rejectUnauthorized === false || Object.keys(options).some((key) => !supportedOptions.has(key))) return;

  scope.mongoTlsUpgrades = (scope.mongoTlsUpgrades ?? 0) + 1;
  return new AtlasSocket(host, port);
}

function asError(error: unknown) {
  return error instanceof Error ? error : new Error("Atlas socket failed");
}

// MongoDB consumes a Node duplex stream. Cloudflare provides the TLS transport
// and verifies the server certificate against the hostname used to connect.
class AtlasSocket extends Duplex {
  readonly remoteAddress: string;
  readonly remotePort: number;
  private socket: Socket;
  private readonly ready: Promise<{ reader: ReadableStreamDefaultReader<Uint8Array>; writer: WritableStreamDefaultWriter<Uint8Array> }>;
  private timeoutMs = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(host: string, port: number) {
    super({ allowHalfOpen: false });
    this.remoteAddress = host;
    this.remotePort = port;
    this.socket = connect({ hostname: host, port }, { secureTransport: "starttls", allowHalfOpen: false });
    this.ready = this.upgrade();
    void this.ready.then(() => {
      if (!this.destroyed) this.emit("secureConnect");
    }, (error) => { this.destroy(asError(error)); });
  }

  private async upgrade() {
    const tcp = this.socket;
    void tcp.closed.catch(() => undefined);
    await tcp.opened;
    if (this.destroyed) throw new Error("Atlas socket closed before TLS");
    const tls = tcp.startTls();
    this.socket = tls;
    void tls.closed.catch((error) => { this.destroy(asError(error)); });
    await tls.opened;
    if (this.destroyed) throw new Error("Atlas socket closed during TLS");
    return { reader: tls.readable.getReader(), writer: tls.writable.getWriter() };
  }

  // These options are not exposed by Cloudflare's TCP socket API.
  setKeepAlive() { return this; }
  setNoDelay() { return this; }

  setTimeout(ms: number) {
    this.timeoutMs = ms;
    this.refreshTimeout();
    return this;
  }

  private refreshTimeout() {
    clearTimeout(this.timer);
    if (!this.destroyed && this.timeoutMs > 0) {
      this.timer = setTimeout(() => { this.emit("timeout"); }, this.timeoutMs);
    }
  }

  override _read() {
    void this.ready.then(({ reader }) => reader.read()).then(({ value, done }) => {
      if (this.destroyed) return;
      this.refreshTimeout();
      this.push(done ? null : Buffer.from(value));
    }).catch((error) => { this.destroy(asError(error)); });
  }

  override _write(chunk: Uint8Array, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
    void this.ready.then(({ writer }) => writer.write(chunk)).then(() => {
      this.refreshTimeout();
      callback();
    }, (error) => callback(asError(error)));
  }

  override _final(callback: (error?: Error | null) => void) {
    void this.ready.then(({ writer }) => writer.close()).then(() => callback(), (error) => callback(asError(error)));
  }

  override _destroy(error: Error | null, callback: (error?: Error | null) => void) {
    clearTimeout(this.timer);
    void this.socket.close().catch(() => undefined);
    callback(error);
  }
}
