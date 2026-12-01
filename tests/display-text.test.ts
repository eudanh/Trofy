import test from "node:test";
import assert from "node:assert/strict";
import {displayText} from "../trofy/display-text.ts";
import {ringPath} from "../trofy/visual-geometry.ts";
test("display drops only invisible emoji selectors while preserving actual title punctuation",()=>{
 const raw="HOT WHEELS™️ Infinite Rush";
 assert.equal(displayText(raw),"HOT WHEELS™ Infinite Rush");
 for(const title of ["PRAGMATA","Assassin's Creed™ Black Flag Resynced","RESIDENT EVIL requiem","Vai Querer Batata?"])assert.equal(displayText(title),title);
 assert.equal(raw,"HOT WHEELS™️ Infinite Rush");
});
test("progress ring starts at twelve, draws the earned fraction and closes only at full progress",()=>{
 assert.equal(ringPath(26,0),"");assert.equal(ringPath(26,NaN),"");
 assert.ok(ringPath(26,.25).endsWith("L24.00 13.00"));
 assert.ok(ringPath(26,1).endsWith("L13.00 2.00"));
 assert.equal(ringPath(26,2),ringPath(26,1));
});
