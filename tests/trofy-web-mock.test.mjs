import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPaired, createMock, WEB_PORT } from "../web/lab/trofy-web/mock-server.mjs";

test("the local Trofy Web mock pairs, restricts media, and revokes old sessions", async t => {
  assert.equal(WEB_PORT, 9111);
  const service = await createMock(await buildPaired(), 0);
  t.after(() => service.disable());
  const url = await service.enable("103497");
  const get = (path, headers = {}) => fetch(url + path, { headers });
  const pair = (pin, origin = url) => fetch(url + "/api/pair", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
  });

  const page = await get("/");
  assert.equal(page.status, 200);
  const script = (await page.text()).match(/src="([^"]+\.js)"/)?.[1];
  assert.ok(script);
  assert.equal((await get(script)).status, 200);
  assert.equal((await get("/api/catalog")).status, 401);
  assert.equal((await get("/api/assets/atlas-photo")).status, 401);
  assert.equal((await pair("103497", "http://invalid.example")).status, 403);
  assert.equal((await pair("103498")).status, 401);

  const paired = await pair("103497");
  assert.equal(paired.status, 204);
  const cookie = paired.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  const headers = { Cookie: cookie.split(";")[0] };
  const catalog = await get("/api/catalog", headers);
  assert.equal(catalog.status, 200);
  assert.equal(catalog.headers.get("cache-control"), "no-store");
  const { captures, games, trophies } = await catalog.json();
  const linked = trophies.find(trophy => trophy.id === captures[1].trophyIds[0]);
  assert.equal(linked.gameId, captures[1].gameId);
  assert.equal(linked.earned, true);
  for (const game of games) {
    const listed = trophies.filter(trophy => trophy.gameId === game.id);
    assert.equal(game.total, listed.length);
    assert.equal(game.earned, listed.filter(trophy => trophy.earned).length);
  }
  const photo = await get(captures[0].source, headers);
  assert.equal(photo.status, 200);
  assert.match(photo.headers.get("content-disposition"), /attachment/);
  await photo.arrayBuffer();
  const clip = await get(captures[1].source, { ...headers, Range: "bytes=0-63" });
  assert.equal(clip.status, 206);
  assert.equal((await clip.arrayBuffer()).byteLength, 64);
  assert.equal((await get(captures[1].source, { ...headers, Range: "bytes=99999999-" })).status, 416);
  assert.equal((await get("/api/assets/no-such-file", headers)).status, 404);

  await service.enable("403486");
  assert.equal((await get("/api/catalog", headers)).status, 401);
  for (let i = 0; i < 5; i++) assert.equal((await pair("103497")).status, 401);
  assert.equal((await pair("403486")).status, 429);
  await service.disable();
  await assert.rejects(get("/"));
});
