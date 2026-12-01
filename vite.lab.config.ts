import { defineConfig, mergeConfig } from "vite";
import { fileURLToPath } from "node:url";
import common from "./vite.config";

const lanPreview = process.env.VITE_TROFY_LAN === "1";
export default mergeConfig(common, defineConfig({
  base: lanPreview ? "/" : "./",
  build: {
    outDir: "dist/web-lab",
    manifest: lanPreview,
    rollupOptions: { input: {
      ...(lanPreview ? {
        pairing: fileURLToPath(new URL("./web/lab/trofy-web-paired.html", import.meta.url)),
      } : {
        current: fileURLToPath(new URL("./index.html", import.meta.url)),
        lab: fileURLToPath(new URL("./web-lab.html", import.meta.url)),
      }),
      trofyWeb: fileURLToPath(new URL("./web/lab/trofy-web.html", import.meta.url)),
    } },
  },
}));
