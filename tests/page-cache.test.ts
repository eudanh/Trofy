import test from "node:test";
import assert from "node:assert/strict";
import { PageCache } from "../trofy/page-cache.ts";
test("returning to a page reuses cached metadata and duplicate requests share one read", async () => {
  const cache = new PageCache<string>(128, 8); let reads = 0;
  const load = async () => { reads++; await Promise.resolve(); return "page"; };
  const values = await Promise.all([cache.read("a", load, () => 8), cache.read("a", load, () => 8)]);
  assert.deepEqual(values, ["page", "page"]); assert.equal(reads, 1);
  assert.equal(await cache.read("a", load, () => 8), "page"); assert.equal(reads, 1);
});
test("500 pages cannot grow memory without bounds; recent pages survive eviction", async () => {
  const cache = new PageCache<string>(100, 8);
  for (let i = 0; i < 500; i++) {
    await cache.read(String(i), async () => String(i), () => 20);
    assert.ok(cache.bytes <= 100); assert.ok(cache.count <= 8);
  }
  assert.equal(cache.get("0"), undefined); assert.equal(cache.get("499"), "499");
  cache.get("495"); await cache.read("500", async () => "500", () => 20);
  assert.equal(cache.get("496"), undefined); assert.equal(cache.get("495"), "495");
});
test("oversized pages and errors do not poison the cache or prevent retries", async () => {
  const cache = new PageCache<string>(10);
  await assert.rejects(cache.read("a", async () => { throw new Error("read failed"); }, () => 1));
  assert.equal(await cache.read("a", async () => "ok", () => 50), "ok");
  assert.equal(cache.count, 0); assert.equal(cache.bytes, 0);
});
