// Local protocol fixture. Only loopback is served, and every file is synthetic.
import { createReadStream } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoTrophies, withDemoTrophyCounts } from "./demo-trophies.mjs";

export const WEB_PORT = 9111;
const sessionAgeSeconds = 2 * 60 * 60;
const base = new URL("./", import.meta.url);
const assets = new Map([
  ["/api/assets/atlas-cover", [new URL("atlas-preview.webp", base), "image/webp"]],
  ["/api/assets/mare-cover", [new URL("mare-preview.webp", base), "image/webp"]],
  ["/api/assets/dunas-cover", [new URL("dunas-preview.webp", base), "image/webp"]],
  ["/api/assets/atlas-photo", [new URL("../../../docs/images/atlas-das-nuvens.png", base), "image/png", "atlas-foto.png"]],
  ["/api/assets/dunas-photo", [new URL("../../../docs/images/dunas-de-ambar.png", base), "image/png", "dunas-foto.png"]],
  ["/api/assets/mare-video", [new URL("mare-lunar-demo.mp4", base), "video/mp4", "mare-clipe.mp4"]],
]);
const catalog = {
  demo: true,
  trophies: demoTrophies,
  games: [
    { id: "atlas", title: "Atlas das Nuvens", genre: "Aventura", description: "Um arquipélago suspenso entre nuvens.", art: "/api/assets/atlas-cover", hours: 28, earned: 18, total: 36 },
    { id: "dunas", title: "Dunas de Âmbar", genre: "Exploração", description: "Encontre cidades escondidas entre arcos de arenito.", art: "/api/assets/dunas-cover", hours: 18, earned: 12, total: 28 },
    { id: "mare", title: "Maré Lunar", genre: "Aventura", description: "Os segredos que a maré deixa para trás.", art: "/api/assets/mare-cover", hours: 37, earned: 42, total: 42, platinum: true },
  ].map(withDemoTrophyCounts),
  captures: [
    { id: "photo", gameId: "atlas", title: "Acima das nuvens", kind: "photo", preview: "/api/assets/atlas-cover", source: "/api/assets/atlas-photo", fileName: "atlas-foto.png", date: "31 out. 2026" },
    { id: "clip", gameId: "mare", title: "O farol da costa", kind: "video", preview: "/api/assets/mare-cover", source: "/api/assets/mare-video", fileName: "mare-clipe.mp4", date: "30 out. 2026", duration: "0:05", trophyIds: ["mare-farol"] },
    { id: "dunas-photo", gameId: "dunas", title: "Travessia das dunas até o último arco de arenito ao pôr do sol", kind: "photo", preview: "/api/assets/dunas-cover", source: "/api/assets/dunas-photo", fileName: "dunas-foto.png", date: "29 out. 2026" },
  ],
};

async function submittedPin(request) {
  if (request.headers["content-type"] !== "application/json") return "";
  let body = "";
  for await (const chunk of request) {
    if (body.length + chunk.length > 128) return "";
    body += chunk;
  }
  try {
    const { pin } = JSON.parse(body);
    return typeof pin === "string" && /^[0-9]{6}$/.test(pin) ? pin : "";
  } catch {
    return "";
  }
}

async function serveFile(request, response, [path, mime, name]) {
  const { size } = await stat(path);
  response.setHeader("Content-Type", mime);
  if (name && mime !== "video/mp4") response.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  let start = 0;
  let end = size - 1;
  if (mime === "video/mp4") {
    response.setHeader("Accept-Ranges", "bytes");
    const range = request.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match?.[1]) {
        start = Number(match[1]);
        if (match[2]) end = Math.min(end, Number(match[2]));
      } else if (match?.[2]) {
        start = Math.max(0, size - Number(match[2]));
      } else start = size;
      if (start > end) {
        response.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
        return;
      }
      response.statusCode = 206;
      response.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
    }
  }
  response.setHeader("Content-Length", end - start + 1);
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  const stream = createReadStream(path, { start, end });
  response.once("close", () => stream.destroy());
  stream.once("error", () => response.destroy());
  stream.pipe(response);
}

export async function createMock(buildDir, port = WEB_PORT) {
  const page = await readFile(join(buildDir, "web/lab/trofy-web-paired.html"));
  const types = { js: "text/javascript", css: "text/css", png: "image/png", ttf: "font/ttf" };
  const publicFiles = new Map();
  for (const name of await readdir(join(buildDir, "assets"))) {
    const mime = types[name.split(".").at(-1)];
    if (mime) publicFiles.set(`/assets/${name}`, [join(buildDir, "assets", name), mime]);
  }
  let server;
  let currentPin;
  let failures = 0;
  let windowEnds = 0;
  const sessions = new Map();

  async function handle(request, response) {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const host = `127.0.0.1:${server.address()?.port}`;
    if (request.headers.host !== host || request.headers["sec-fetch-site"] === "cross-site") {
      response.writeHead(403).end();
      return;
    }
    const pathname = new URL(request.url, `http://${host}`).pathname;
    const now = Date.now();
    if (pathname === "/api/pair" && request.method === "POST") {
      if (request.headers.origin !== `http://${host}`) {
        response.writeHead(403).end();
        return;
      }
      if (now >= windowEnds) { failures = 0; windowEnds = now + 60_000; }
      if (failures >= 5) {
        response.writeHead(429, { "Retry-After": Math.ceil((windowEnds - now) / 1000) }).end();
        return;
      }
      // Reserve an attempt before reading the body so concurrent posts are bounded.
      failures++;
      const pin = await submittedPin(request);
      if (!pin || !currentPin || !timingSafeEqual(Buffer.from(pin), currentPin)) {
        response.writeHead(401).end();
        return;
      }
      failures = Math.max(0, failures - 1);
      for (const [token, expires] of sessions) if (expires <= now) sessions.delete(token);
      if (sessions.size >= 16) sessions.delete(sessions.keys().next().value);
      const token = randomBytes(32).toString("hex");
      sessions.set(token, now + sessionAgeSeconds * 1000);
      response.writeHead(204, {
        "Set-Cookie": `trofy_web=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${sessionAgeSeconds}`,
      }).end();
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405).end();
      return;
    }
    if (pathname.startsWith("/api/")) {
      const token = /(?:^|;\s*)trofy_web=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie ?? "")?.[1];
      if ((sessions.get(token) ?? 0) <= now) {
        response.writeHead(401).end();
      } else if (pathname === "/api/catalog") {
        response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(catalog));
      } else if (pathname.startsWith("/api/game-media/") && catalog.games.some(game => game.id === pathname.split("/").at(-1))) {
        const captures = catalog.captures.filter(capture => capture.gameId === pathname.split("/").at(-1));
        response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ captures, next: "" }));
      } else if (assets.has(pathname)) {
        await serveFile(request, response, assets.get(pathname));
      } else response.writeHead(404).end();
      return;
    }
    if (pathname === "/") {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page);
    } else if (publicFiles.has(pathname)) {
      await serveFile(request, response, publicFiles.get(pathname));
    } else response.writeHead(404).end();
  }

  return {
    async enable(pin) {
      if (typeof pin !== "string" || !/^[0-9]{6}$/.test(pin)) throw new Error("O PIN deve ter seis dígitos.");
      currentPin = Buffer.from(pin);
      sessions.clear();
      failures = 0;
      windowEnds = 0;
      if (!server) {
        const listener = createServer({ requestTimeout: 8_000, headersTimeout: 4_000, maxHeaderSize: 8_192 }, (request, response) => {
          handle(request, response).catch(() => {
            if (response.headersSent) response.destroy();
            else response.writeHead(500).end();
          });
        });
        await new Promise((resolve, reject) => {
          listener.once("error", reject);
          listener.listen(port, "127.0.0.1", resolve);
        });
        server = listener;
      }
      return `http://127.0.0.1:${server.address().port}`;
    },
    async disable() {
      currentPin = undefined;
      sessions.clear();
      if (server) {
        const listener = server;
        const closed = new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
        listener.closeAllConnections();
        await closed;
        server = undefined;
      }
    },
  };
}

export async function buildPaired() {
  const { build } = await import("vite");
  const outDir = fileURLToPath(new URL("../../../output/trofy-web-paired/", base));
  await build({
    configFile: false, publicDir: false, logLevel: "warn",
    build: {
      outDir, emptyOutDir: true, assetsInlineLimit: 0,
      rollupOptions: { input: fileURLToPath(new URL("../trofy-web-paired.html", base)) },
    },
  });
  return outDir;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const mock = await createMock(await buildPaired());
  const pin = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const url = await mock.enable(pin);
  console.log(`Trofy Web de teste em ${url}\nPIN temporário da demonstração: ${pin}`);
}
