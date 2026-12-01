import React from "react";
import "./browser-feedback";
import { createRoot } from "react-dom/client";
import App from "../trofy/App";
import { Preview } from "./native-adapter";
import "./preview.css";
globalThis.__trofyPreview = true;
createRoot(document.getElementById("root")!).render(
  <Preview>
    <App />
  </Preview>,
);
