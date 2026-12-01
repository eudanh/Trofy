import { build } from "vite";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [directory, source] = process.argv.slice(2);
if (!directory || !source) throw new Error("Expected output directory and C++ output file");
const diagnostics = process.argv.includes("--diagnostics") || process.env.TROFY_WEB_DIAGNOSTICS === "1";
await build({
  configFile: false, publicDir: false, logLevel: "warn",
  define: {"import.meta.env.TROFY_PACKAGED_WEB":"true","import.meta.env.TROFY_WEB_DIAGNOSTICS_DEFAULT":JSON.stringify(diagnostics)},
  build: { outDir: directory, emptyOutDir: true, assetsInlineLimit: 0,
    rollupOptions: { input: resolve("web/lab/trofy-web-paired.html") } },
});
const types = new Map([["js","text/javascript"],["css","text/css"],["png","image/png"],["ttf","font/ttf"]]);
const files = [["/", "text/html; charset=utf-8", "web/lab/trofy-web-paired.html"]];
for (const name of (await readdir(resolve(directory, "assets"))).sort()) {
  const mime = types.get(name.split(".").at(-1));
  if (!mime || !/^[\w.-]+$/.test(name)) throw new Error("Unexpected web asset");
  files.push([`/assets/${name}`, mime, `assets/${name}`]);
}
let bytes = 0;
let cpp = '#include "web_service.hpp"\nnamespace trofy {\n';
for (const [i, [, , name]] of files.entries()) {
  const contents = await readFile(resolve(directory, name));
  bytes += contents.length;
  if (bytes > 1024 * 1024) throw new Error("Web assets exceeded 1 MiB");
  cpp += `static const unsigned char asset_${i}[] = {`;
  for (let at=0;at<contents.length;at+=256) cpp += contents.subarray(at,at+256).join(",") + ",\n";
  cpp += "};\n";
}
cpp += "const WebAsset web_assets[] = {\n";
for (const [i,[path,mime]] of files.entries()) cpp += `{${JSON.stringify(path)},${JSON.stringify(mime)},asset_${i},sizeof asset_${i}},\n`;
cpp += `};\nconst std::size_t web_asset_count = ${files.length};\n}\n`;
await writeFile(source, cpp);
