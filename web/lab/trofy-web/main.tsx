import { readWebLanguage, translator } from "./web-language";
import { createRoot } from "react-dom/client";
import { App, type WebCatalog } from "./App";
import { atlasHero, captures, games } from "./catalog";
import { demoTrophies, withDemoTrophyCounts } from "./demo-trophies.mjs";

const t = translator(readWebLanguage());
const root = createRoot(document.getElementById("root")!);
const demoCatalog: WebCatalog = {
  games: games.map(withDemoTrophyCounts), captures, demo: true,
  trophies: demoTrophies, heroSrcSet: `${games[0].art} 640w, ${atlasHero} 1120w`,
};

if ((import.meta.env.DEV || import.meta.env.VITE_TROFY_LAN === "1")
    && new URLSearchParams(location.search).has("local")) {
  root.render(<p role="status">{t("Carregando coleção local…")}</p>);
  void fetch("/catalog.json", { cache: "no-store" })
    .then(response => {
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("Catálogo local indisponível");
      }
      return response.json();
    })
    .then(catalog => root.render(<App catalog={catalog} />))
    .catch(() => root.render(<p role="alert">{t("Não foi possível abrir a coleção local.")}</p>));
} else {
  root.render(<App catalog={demoCatalog} />);
}
