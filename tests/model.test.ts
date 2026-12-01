import test from "node:test";
import assert from "node:assert/strict";
import { games, trophiesFor, summary, searchGames, complete, gameHours, trophyCount, percent, playedDate } from "../trofy/model.ts";
test("earned counts, rarity tiers and platinum agree for every demo game", () => {
  for (const game of games) {
    const trophies = trophiesFor(game);
    assert.equal(trophies.length, game.total);
    assert.equal(trophies.filter((t) => t.earned).length, game.earned);
    assert.equal(
      trophies.find((t) => t.tier === "platinum")?.earned,
      game.earned === game.total,
    );
    assert.equal(new Set(trophies.map((t) => t.id)).size, game.total);
  }
  const s = summary();
  assert.equal(
    s.trophies,
    games.reduce((sum, g) => sum + g.earned, 0),
  );
  assert.equal(
    Object.values(s.tiers).reduce((a, b) => a + b, 0),
    s.trophies,
  );
});
test("empty collections stay empty instead of synthesizing statistics", () => {
  assert.deepEqual(summary([]), {
    games: 0,
    minutes: 0,
    trophies: 0,
    tiers: { platinum: 0, gold: 0, silver: 0, bronze: 0 },
  });
});
test("search accepts accents and completion filter excludes incomplete records", () => {
  assert.equal(searchGames("ragnarok")[0].id, "gow");
  assert.equal(searchGames("RAGNARÖK")[0].id, "gow");
  assert.deepEqual(
    searchGames("", true).map((g) => g.id),
    ["spider"],
  );
});
test("missing native information never becomes a platinum or measured zero", () => {
  const game = { ...games[0], total: 0, earned: 0, timeKnown: false, trophiesKnown: false };
  assert.equal(complete(game), false);
  assert.equal(gameHours(game), "—");
  assert.equal(trophyCount(game), "—");
  assert.equal(percent(game), 0);
  assert.equal(complete({ ...game, total: 1, earned: 1 }), false);
});
test("native dates fit the timeline and preserve their declared UTC clock", () => {
  assert.equal(playedDate("2026-10-16T09:31:50.00Z", true), "16/10");
  assert.equal(playedDate("2026-10-16T09:31:50.00Z"), "16/10/2026 · 09:31 UTC");
  assert.equal(playedDate("2026-02-29T09:31:50Z"), "Data indisponível");
  assert.equal(playedDate("2024-02-29T09:31:50Z",true), "29/02");
  assert.equal(playedDate("2026-10-16T25:31:50Z"), "Data indisponível");
  assert.equal(playedDate("Hoje"), "Hoje");
});
