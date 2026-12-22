import { handleRequest, initDataOnce } from "../../app.mjs";
import { Readable } from "node:stream";

function headersFromNode(headers = {}) {
  const out = new Headers();
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => out.append(key, String(v)));
    else out.set(key, String(value));
  }
  return out;
}

function toNodeRequest(request, context) {
  const url = new URL(request.url);
  const headers = Object.fromEntries(request.headers.entries());
  const ip = context?.ip || headers["x-nf-client-connection-ip"] || headers["x-forwarded-for"] || "";
  if (ip) headers["x-forwarded-for"] = ip;
  headers.host = headers.host || url.host;
  headers["x-forwarded-proto"] = headers["x-forwarded-proto"] || url.protocol.replace(":", "");
  const hasBody = !(request.method === "GET" || request.method === "HEAD") && request.body;
  const body = hasBody ? Readable.fromWeb(request.body) : Readable.from([]);
  const req = Object.assign(body, {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    socket: { remoteAddress: String(ip).split(",")[0].trim() || "127.0.0.1" },
  });
  return req;
}

function createNodeResponse(resolve) {
  const chunks = [];
  const res = {
    statusCode: 200,
    headersSent: false,
    setHeader(name, value) { this._headers = this._headers || {}; this._headers[name] = value; },
    writeHead(status, headers = {}) {
      this.statusCode = status;
      this.headersSent = true;
      this._headers = { ...(this._headers || {}), ...headers };
    },
    end(body = "") {
      if (body !== undefined && body !== null && body !== "") chunks.push(Buffer.isBuffer(body) ? body : Buffer.from(body));
      const headers = headersFromNode(this._headers || {});
      const buf = Buffer.concat(chunks);
      const isText = /json|text|xml|html|svg|javascript|css/.test(headers.get("content-type") || "");
      resolve(new Response(isText ? buf.toString("utf8") : buf, { status: this.statusCode || 200, headers }));
    },
  };
  return res;
}

export default async (request, context) => {
  await initDataOnce();
  return await new Promise((resolve, reject) => {
    const req = toNodeRequest(request, context);
    const res = createNodeResponse(resolve);
    Promise.resolve(handleRequest(req, res)).catch((error) => {
      console.error(error);
      resolve(new Response(JSON.stringify({ error: error.message || "Server error." }), {
        status: 500,
        headers: { "content-type": "application/json; charset=utf-8" },
      }));
    });
  });
};

export const config = {
  path: ["/api/*", "/robots.txt", "/sitemap.xml"],
};
