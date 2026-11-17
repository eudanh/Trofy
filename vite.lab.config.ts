import { defineConfig, mergeConfig } from "vite";
import { fileURLToPath } from "node:url";
import common from "./vite.config";

export default mergeConfig(common, defineConfig({
  base: "./",
  build: {
    outDir: "dist/web-lab",
    rollupOptions: { input: {
      current: fileURLToPath(new URL("./index.html", import.meta.url)),
      lab: fileURLToPath(new URL("./web-lab.html", import.meta.url)),
    } },
  },
}));
