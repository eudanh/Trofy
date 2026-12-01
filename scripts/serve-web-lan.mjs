import { randomBytes, randomInt } from "node:crypto";
import { createServer, request } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const host = process.argv[2];
if (!/^\d+\.\d+\.\d+\.\d+$/.test(host ?? "") || host === "0.0.0.0") {
  throw new Error("Informe o IPv4 local do PC.");
}
const port = 9111;
const pin = String(randomInt(100000, 1000000));
const session = randomBytes(32).toString("hex");
const entry = "/web/lab/trofy-web.html";
const root = "output/trofy-web-lan";
const pairingEntry = "web/lab/trofy-web-paired.html";
const pairingPage = await readFile(join(root, pairingEntry));
const manifest = JSON.parse(await readFile(join(root, ".vite/manifest.json"), "utf8"));
const pairingAssets = new Set();

function collectPairingAssets(key) {
  const chunk = manifest[key];
  if (pairingAssets.has("/" + chunk.file)) return;
  pairingAssets.add("/" + chunk.file);
  for (const file of [...(chunk.css ?? []), ...(chunk.assets ?? [])]) pairingAssets.add("/" + file);
  for (const dependency of chunk.imports ?? []) collectPairingAssets(dependency);
}
collectPairingAssets(pairingEntry);

const catalog = await (await fetch("http://127.0.0.1:5176/catalog.json")).json();
const files = new Set(["/catalog.json", ...catalog.games.map(game => game.art),
  ...catalog.captures.flatMap(capture => [capture.preview, capture.source])]);
const assets = new Set((await readdir(join(root, "assets"))).map(name => "/assets/" + name));
const types = { js: "text/javascript", css: "text/css", svg: "image/svg+xml",
  png: "image/png", webp: "image/webp", mp4: "video/mp4", ttf: "font/ttf" };
let attempts = 0;
let nextWindow = 0;

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname;
  const modern = url.searchParams.get("interface") === "nova";
  const preview = entry + "?local" + (modern ? "&interface=nova" : "");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'");
  if (req.method === "POST" && path === "/unlock") {
    const now = Date.now();
    if (now >= nextWindow) { attempts = 0; nextWindow = now + 60_000; }
    if (++attempts > 10) { res.writeHead(429).end("Try again in one minute."); return; }
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 64) { res.writeHead(400).end(); return; }
    }
    if (new URLSearchParams(body).get("pin") === pin) {
      res.writeHead(303, { Location: preview,
        "Set-Cookie": `trofy_lan=${session}; Path=/; HttpOnly; SameSite=Strict` }).end();
    } else {
      res.writeHead(303, { Location: "/?erro=1" + (modern ? "&interface=nova" : "") }).end();
    }
    return;
  }
  if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405).end(); return; }
  const authorized = req.headers.cookie?.split(/; */).includes("trofy_lan=" + session);
  if (!authorized && !pairingAssets.has(path)) {
    if (path !== "/" && path !== entry) { res.writeHead(403).end(); return; }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(pairingPage);
    return;
  }
  if (path === "/") { res.writeHead(302, { Location: preview }).end(); return; }
  if (files.has(path)) {
    const upstream = request({ host: "127.0.0.1", port: 5176, path, method: req.method,
      headers: req.headers.range ? { Range: req.headers.range } : {} }, response => {
      const headers = { ...response.headers, "cache-control": "no-store" };
      res.writeHead(response.statusCode, headers);
      response.pipe(res);
    });
    upstream.on("error", () => res.writeHead(502).end());
    res.on("close", () => upstream.destroy());
    upstream.end();
    return;
  }
  if (path !== entry && path !== "/favicon.svg" && !assets.has(path)) {
    res.writeHead(404).end(); return;
  }
  try {
    const body = await readFile(join(root, path.slice(1)));
    res.writeHead(200, { "Content-Type": path === entry ? "text/html; charset=utf-8"
      : types[path.split(".").pop()] ?? "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(port, host, () => console.log(`http://${host}:${port}/ PIN ${pin}`));
