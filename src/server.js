import http from "node:http";
import os from "node:os";
import { URL } from "node:url";
import { config } from "./config.js";
import { discoverSessions, getSessionById, getSessionLogs } from "./discovery.js";
import { renderIndex } from "./ui.js";
import { nowIso, safeJson } from "./utils.js";

const unauthorized = (response) =>
  safeJson(response, 401, {
    error: "unauthorized",
    message: "Provide a matching bearer token or use localhost."
  });

const notFound = (response) =>
  safeJson(response, 404, {
    error: "not_found"
  });

const isLoopback = (address) =>
  !address ||
  address === "::1" ||
  address === "127.0.0.1" ||
  address === "::ffff:127.0.0.1";

const isAuthorized = (request) => {
  if (!config.authToken) {
    return true;
  }

  if (isLoopback(request.socket.remoteAddress)) {
    return true;
  }

  const authHeader = request.headers.authorization || "";
  return authHeader === `Bearer ${config.authToken}`;
};

const routes = (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

  if (!isAuthorized(request)) {
    return unauthorized(response);
  }

  if (request.method === "GET" && url.pathname === "/") {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(renderIndex());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/health") {
    return safeJson(response, 200, {
      ok: true,
      generatedAt: nowIso()
    });
  }

  if (request.method === "GET" && url.pathname === "/api/meta") {
    return safeJson(response, 200, {
      host: os.hostname(),
      generatedAt: nowIso(),
      authEnabled: Boolean(config.authToken),
      defaults: {
        previewLines: config.sessionPreviewLines,
        logLinesDefault: config.logLinesDefault,
        logLinesMax: config.logLinesMax
      }
    });
  }

  if (request.method === "GET" && url.pathname === "/api/sessions") {
    return safeJson(response, 200, discoverSessions());
  }

  const sessionMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)$/);
  if (request.method === "GET" && sessionMatch) {
    const session = getSessionById(decodeURIComponent(sessionMatch[1]));
    return session ? safeJson(response, 200, session) : notFound(response);
  }

  const logsMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)\/logs$/);
  if (request.method === "GET" && logsMatch) {
    const lines = Number.parseInt(url.searchParams.get("lines") || "", 10);
    const payload = getSessionLogs(decodeURIComponent(logsMatch[1]), lines);
    return payload ? safeJson(response, 200, payload) : notFound(response);
  }

  return notFound(response);
};

const server = http.createServer((request, response) => {
  try {
    routes(request, response);
  } catch (error) {
    safeJson(response, 500, {
      error: "internal_error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

server.listen(config.port, config.host, () => {
  console.log(
    JSON.stringify({
      event: "server_started",
      host: config.host,
      port: config.port,
      authEnabled: Boolean(config.authToken)
    })
  );
});
