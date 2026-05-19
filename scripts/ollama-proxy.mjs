import http from "node:http";

const HOST = process.env.OLLAMA_PROXY_HOST ?? "127.0.0.1";
const PORT = Number(process.env.OLLAMA_PROXY_PORT ?? "11435");
const SECRET = process.env.OLLAMA_PROXY_SECRET;
const UPSTREAM = (process.env.OLLAMA_UPSTREAM ?? "http://127.0.0.1:11434").replace(
  /\/$/,
  "",
);

const ALLOWED_PATHS = new Set(["/api/chat", "/api/tags"]);

if (!SECRET) {
  console.error("OLLAMA_PROXY_SECRET is required.");
  process.exit(1);
}

function isAuthorized(request) {
  const header = request.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return token === SECRET;
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${HOST}:${PORT}`);
  const path = url.pathname;

  if (!ALLOWED_PATHS.has(path)) {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  if (!isAuthorized(request)) {
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Unauthorized" }));
    return;
  }

  if (request.method !== "GET" && request.method !== "POST") {
    response.writeHead(405, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    const body =
      request.method === "POST" ? await readBody(request) : undefined;

    const upstream = await fetch(`${UPSTREAM}${path}`, {
      method: request.method,
      headers: {
        "Content-Type": request.headers["content-type"] ?? "application/json",
      },
      body,
    });

    const responseBody = Buffer.from(await upstream.arrayBuffer());
    response.writeHead(upstream.status, {
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    });
    response.end(responseBody);
  } catch (error) {
    console.error("Proxy error:", error);
    response.writeHead(502, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Upstream unavailable" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Ollama proxy listening on http://${HOST}:${PORT}`);
  console.log(`Forwarding to ${UPSTREAM}`);
});
