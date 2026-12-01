import test from "node:test";
import assert from "node:assert/strict";
import { artFailureLabel, readingSummary } from "../trofy/diagnostic-data.ts";
import type { Snapshot } from "../trofy/startup.ts";
import { games } from "../trofy/model.ts";
test("session-only storage is explicit without claiming a failed data read",()=>{
 const s:Snapshot={profile:"Local",mode:"live",games:[games[0]],trophies:[],memories:[],diagnostics:["CACHE:SESSION_ONLY"]};
 assert.match(readingSummary(s).join(" "),/memória/);assert.match(readingSummary(s).join(" "),/cada abertura/);
});

test("partial diagnostics distinguish missing hours, trophies and bounded history", () => {
  const s: Snapshot = { profile: "Local", mode: "live", partial: true, games: [{ ...games[0], timeKnown: false, trophiesKnown: false }], trophies: [], memories: [], diagnostics: ["DB:ROWS:4097:STEP:18:LIMIT"] };
  assert.equal(readingSummary(s).length, 3);
  assert.match(readingSummary(s).join(" "), /tempo de uso/);
  assert.match(readingSummary(s).join(" "), /limite de registros/);
  assert.doesNotMatch(artFailureLabel("cover:ART:ERROR:1"), /memória/);
  assert.match(artFailureLabel("mediaThumb:ART:ERROR:3"), /memória/);
});
