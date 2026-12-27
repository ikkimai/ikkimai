/**
 * Local Live Preview Server (`server.js`)
 * Serves index.html and live-rebuilt SVGs with Dark/Light and EN/PT-BR switching.
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.join(__dirname, "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};

function rebuildClean() {
  Object.keys(require.cache).forEach((key) => {
    if (key.includes(`${path.sep}scripts${path.sep}`)) {
      delete require.cache[key];
    }
  });
  const build = require("./build");
  build();
}

try {
  rebuildClean();
} catch (err) {
  console.warn("[Preview Server] Initial build warning:", err.message);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/rebuild" && req.method === "POST") {
    try {
      const t0 = Date.now();
      rebuildClean();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, ms: Date.now() - t0 }));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  const target = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const fullPath = path.resolve(ROOT_DIR, target);

  if (!fullPath.startsWith(ROOT_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }

  const ext = path.extname(fullPath);
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-store"
  });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[Preview Server] Open http://localhost:${PORT} to inspect your GitHub Profile SVGs.`);
});
