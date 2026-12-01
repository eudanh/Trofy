import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("app keeps sandbox mode and disables the framework's external networking", () => {
  const config = JSON.parse(
    readFileSync(new URL("../trofy/app.json", import.meta.url), "utf8").replace(
      /^\uFEFF/,
      "",
    ),
  );
  assert.equal(config.networking, false);
  assert.equal(config.filesystemAccess, "sandbox");
  assert.equal(config.timeoutSeconds, 0);
});
test("native boundary exposes only user profile and system-language reads", () => {
  const source = readFileSync(
    new URL("../native/read_only_api.cpp", import.meta.url),
    "utf8",
  );
  const calls = [...source.matchAll(/\b(sce\w+)\s*\(/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(calls)].sort(), [
    "sceSystemServiceParamGetInt",
    "sceUserServiceGetForegroundUser",
    "sceUserServiceGetUserName",
  ]);
  for (const operation of [
    "fopen(",
    "unlink(",
    "rename(",
    "mkdir(",
    "chmod(",
    "ptrace(",
    "sceNetSocket(",
    "sceKernelOpen(",
  ])
    assert.ok(!source.includes(operation), operation);
});
test("render host exposes no general payload, elevation or mutable file API and cleans up", () => {
  const source = readFileSync(
    new URL("../native/trofy_host.cpp", import.meta.url),
    "utf8",
  );
  for (const operation of [
    "filesystem_access",
    "payload_loader",
    "network::",
    "archives::",
    "packages::",
    "fopen(",
    "mkdir(",
    "unlink(",
    "system(",
    "fork(",
    "execve(",
  ])
    assert.ok(!source.includes(operation), operation);
  assert.ok(source.includes("er_runtime_shutdown()"));
  assert.ok(source.includes("pad.close()"));
  assert.ok(source.includes("display.close()"));
});


test("language integration cannot become a weak app import or a helper service dependency", () => {
  const api=readFileSync(new URL("../native/read_only_api.cpp",import.meta.url),"utf8");
  assert.match(api,/int sceSystemServiceParamGetInt\(int parameter,int\* value\);/);
  assert.ok(!/sceSystemServiceParamGetInt[^;]*weak/.test(api));
  const build=readFileSync(new URL("../scripts/build-ps5.py",import.meta.url),"utf8");
  assert.ok(build.includes("Language dependency escaped into the reader helper"));
  assert.ok(build.includes("not an unresolved weak symbol"));
});
