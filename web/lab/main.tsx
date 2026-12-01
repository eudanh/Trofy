import React from "react";
import { createRoot } from "react-dom/client";
import {GalleryStudy} from "./gallery-study";
import {BrandLoading} from "./brand-loading";
import {useReadmePreview} from "./readme-preview";
import App from "../../trofy/App";
import { Preview } from "../native-adapter";
import "../preview.css";
import "./library.css";
import "./game-entry.css";
import "../browser-feedback";
import {demoSnapshot} from "../../trofy/startup";
import type {Snapshot} from "../../trofy/startup";
const privateFixtures=import.meta.glob("./fixtures/square-collection.json",{eager:true,query:"?raw",import:"default"}) as Record<string,string>;
if(new URLSearchParams(location.search).get("preview")==="readme")useReadmePreview();

// Offline fixture supplied by the user. Only this PC study uses it.
if (new URLSearchParams(location.search).get("library") === "squares" && privateFixtures["./fixtures/square-collection.json"]) {
  const fixture = JSON.parse(privateFixtures["./fixtures/square-collection.json"]) as Snapshot;
  const covers = import.meta.glob("./fixtures/square-covers/*.png", {eager:true,query:"?url",import:"default"}) as Record<string,string>;
  fixture.games = fixture.games.map(game => ({...game, cover:covers[`./fixtures/square-covers/${game.id}.png`]}));
  Object.assign(demoSnapshot, fixture);
}

// This entry exists only in the browser. The native entry remains trofy/App.tsx.
globalThis.__trofyPreview = true;
createRoot(document.getElementById("root")!).render(
  <Preview lab>{new URLSearchParams(location.search).get("brand")==="loading"?<BrandLoading/>:new URLSearchParams(location.search).get("gallery")==="study"?<GalleryStudy/>:<App/>}</Preview>,
);
