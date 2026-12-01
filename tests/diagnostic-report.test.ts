import test from "node:test";
import assert from "node:assert/strict";
import { boundedCodes, diagnosticReport, safeDiagnosticCode } from "../trofy/diagnostic-report.ts";
import type { Snapshot } from "../trofy/startup.ts";
const snapshot:Snapshot={profile:"PRIVATE NAME",mode:"live",games:[],trophies:[],memories:[],fromCache:true,partial:true,diagnostics:["CACHE:MERGED","DB:ROWS:600:STEP:101"]};
test("support report excludes personal data and distinguishes cache from complete index",()=>{
  const report=diagnosticReport(snapshot,"ORIGINAL:OK:23:FAIL:2",undefined,128,["background:PPSA18605 | ART:MEMORY_BUDGET"],["/user/home/private-name/photo.png"]);
  const text=JSON.stringify(report);
  assert.doesNotMatch(text,/PRIVATE NAME|private-name|\/user/);
  assert.match(text,/FROM_CACHE:1/);assert.match(text,/INDEX:\?/);
  assert.match(text,/ARENA:UNKNOWN/);assert.match(text,/CACHE_LIMIT:128/);
  assert.equal(report.errorCount,1);assert.equal(report.historyCount,1);
  assert.match(text,/background:PPSA18605/);assert.match(text,/CODE:REDACTED/);
});
test("bounded one-screen report groups repetitions and indicates overflow",()=>{
  const rows=boundedCodes([...Array(10).fill("ART:MEMORY_BUDGET"),...Array.from({length:50},(_,i)=>`DB:ERROR:${i}`)],6);
  assert.equal(rows.length,6);assert.match(rows[0],/x10/);assert.match(rows[5],/OUTROS:46.*total:60/);
  assert.ok(rows.every(row=>row.length<=70));
  assert.equal(safeDiagnosticCode("C:\\Users\\ExampleUser\\secret"),"CODE:REDACTED");
  assert.equal(safeDiagnosticCode("mediaThumb:/user/private/capture.jpg | ART:ERROR:2"),"mediaThumb:ID_OCULTO | ART:ERROR:2");
});
test("memory report describes own arena separately from decoded pixels",()=>{
  const m={heapCapacity:256*1048576,heapUsed:180*1048576,heapPeak:210*1048576,allocationFailures:0,pixelUsed:99*1048576,pixelPeak:111*1048576,pixelLimit:128*1048576};
  const report=diagnosticReport(snapshot,"",m,128,[],[]);
  assert.ok(report.images.includes("ARENA_USED:180.0 / 256.0 MiB"));
  assert.ok(report.images.includes("PIXELS_USED:99.0  PEAK:111.0 MiB"));
});
