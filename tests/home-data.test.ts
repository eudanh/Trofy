import test from "node:test";
import assert from "node:assert/strict";
import { homeMemories, recentMemories, highlightedTrophy, collectionMetrics } from "../trofy/home-data.ts";
import type { Snapshot } from "../trofy/startup.ts";
import { games, allTrophies } from "../trofy/model.ts";

test("home previews are deduplicated, ordered and bounded without mutating cached pages", () => {
  const make = (id: string, date: string) => ({ id, date, gameId: "PPSA00001", kind: "image" as const, title: id });
  const page = [make("old", "2026-10-01T00:00:00Z"), make("new", "2026-10-17T00:00:00Z"), make("unknown", "bad")];
  const next = [page[1], make("middle", "2026-10-16T00:00:00Z"), make("other", "2026-10-12T00:00:00Z")];
  assert.deepEqual(homeMemories(page, next).map((m) => m.id), ["new", "middle", "other"]);
  assert.deepEqual(page.map((m) => m.id), ["old", "new", "unknown"]);
});

test("home history limits metadata to twelve while retaining independent groups of three", () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ id: String(i), date: `2026-10-${String(i + 1).padStart(2, "0")}T00:00:00Z`, gameId: "PPSA00001", title: "Photo", kind: "image" as const }));
  assert.equal(recentMemories(6, rows).length, 6);
  assert.equal(recentMemories(500, rows).length, 12);
  assert.deepEqual(recentMemories(6, rows).slice(3, 6).map((m) => m.id), ["16", "15", "14"]);
});
test("home never presents unknown trophy states as an earned highlight or missing totals as zero", () => {
  const s: Snapshot = { mode: "live", profile: "Local", games: [{ ...games[0], timeKnown: false, trophiesKnown: false, total: 0, earned: 0 }], trophies: [{ ...allTrophies[0], earned: true, stateKnown: false }], memories: [], detailsDeferred: true };
  assert.equal(highlightedTrophy(s), undefined);
  assert.deepEqual(collectionMetrics(s).map((x) => x.value), ["1", "—", "—", "—"]);
});
test("home counts a confirmed platinum once while other trophy details are pending", () => {
  const game = {...games[0], detailLoaded: false};
  const platinum = {...allTrophies[0], gameId: game.id, tier: "platinum" as const, earned: true, stateKnown: true};
  const s: Snapshot = { mode: "live", profile: "Local", games: [game], trophies: [platinum, platinum], memories: [], detailsDeferred: true };
  assert.equal(collectionMetrics(s)[3].value, "1");
  assert.equal(collectionMetrics({...s,trophies:[]})[3].value, "—");
});

test("native lite Date.now-only profile sorts valid UTC fractions without Date.parse", () => {
  const parse = Date.parse;
  Date.parse = undefined as unknown as typeof Date.parse;
  try {
    const make = (id: string, date: string) => ({ id, date, gameId: "PPSA00001", title: id, kind: "image" as const });
    const rows = [make("invalid", "2026-02-30T01:00:00Z"), make("whole", "2026-10-16T00:00:00Z"), make("tenth", "2026-10-16T00:00:00.1Z"), make("hundredth", "2026-10-16T00:00:00.01Z"), make("equivalent", "2026-10-16T00:00:00.100Z")];
    assert.deepEqual(homeMemories(rows).map((m) => m.id), ["tenth", "equivalent", "hundredth"]);
    assert.deepEqual(homeMemories(rows.slice(0, 2)).map((m) => m.id), ["whole", "invalid"]);
  } finally { Date.parse = parse; }
});

test("highlight prefers the best earned tier in the last played game",()=>{
 const game=games[0];const base={...allTrophies[0],gameId:game.id,earned:true,stateKnown:true};
 const s:Snapshot={mode:"live",profile:"Local",games:[game],memories:[],trophies:[{...base,id:"silver",tier:"silver"},{...base,id:"gold",tier:"gold"},{...base,id:"locked",tier:"platinum",earned:false}]};
 assert.equal(highlightedTrophy(s)?.id,"gold");
 s.trophies.push({...base,id:"platinum",tier:"platinum"});assert.equal(highlightedTrophy(s)?.id,"platinum");
});
