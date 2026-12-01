import test from "node:test";
import assert from "node:assert/strict";
import {clearDiagnostics, diagnosticSnapshot, diagnosticsText, recordDiagnostic, sanitizeDiagnostic, setDiagnostics} from "../web/lab/trofy-web/diagnostics.ts";

test("web diagnostic reports redact secrets and private addresses",()=>{
 const raw="https://192.168.1.20:9111/api/file?ticket="+"a".repeat(32)+" PIN=123456 C:\\Users\\ExampleUser\\secret";
 const clean=sanitizeDiagnostic(raw);
 for(const forbidden of ["192.168", "123456", "aaaa", "ExampleUser"])assert.ok(!clean.includes(forbidden));
 assert.ok(!sanitizeDiagnostic("Network error at 192.168.1.20 or [fe80::1234]").includes("192.168"));
 assert.ok(!sanitizeDiagnostic("Network error at 192.168.1.20 or [fe80::1234]").includes("fe80"));
 setDiagnostics(true);recordDiagnostic("MEDIA_ERROR","player",{mediaCode:3,message:raw,pin:"123456",url:raw});
 const report=diagnosticsText();assert.ok(report.includes('"mediaCode": 3'));assert.ok(!report.includes("123456"));assert.ok(!report.includes('"url"'));setDiagnostics(false);
});
test("diagnostic recording is bounded, deduplicated and can be disabled",()=>{
 setDiagnostics(true);for(let i=0;i<250;i++)recordDiagnostic("HTTP_503","catalog",{status:503,attempt:i});
 assert.equal(diagnosticSnapshot().events.length,200);
 recordDiagnostic("HTTP_503","catalog",{status:503,attempt:249});assert.equal(diagnosticSnapshot().events.length,200);
 clearDiagnostics();assert.equal(diagnosticSnapshot().events.length,0);
 setDiagnostics(false);recordDiagnostic("ERROR","player");assert.equal(diagnosticSnapshot().events.length,0);
});
