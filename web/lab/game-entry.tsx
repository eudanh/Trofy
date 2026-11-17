import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Game } from "../../trofy/model";
import { gameImages } from "./assets";
import { useLabPreferences } from "./preferences";

type Entry = { id: number; source: string; x: number; y: number; width: number; height: number };

export function useGameEntry() {
  const { reduced } = useLabPreferences();
  const [entry, setEntry] = useState<Entry | null>(null);
  const sequence = useRef(0);
  function clear(id?: number) { setEntry(value => id === undefined || value?.id === id ? null : value); }
  function start(cover: HTMLElement | null) {
    if (!cover || reduced) return;
    const frame = cover.closest(".trofy-canvas")?.getBoundingClientRect();
    const image = cover.querySelector("img");
    if (!frame?.width || !image?.complete || !image.naturalWidth) return;
    const bounds = cover.getBoundingClientRect();
    const scale = 1600 / frame.width;
    setEntry({ id: ++sequence.current, source: image.currentSrc || image.src,
      x: (bounds.left - frame.left) * scale, y: (bounds.top - frame.top) * scale,
      width: bounds.width * scale, height: bounds.height * scale });
  }
  return { entry, start, clear };
}

export function GameEntryOverlay({ entry, complete }: { entry: Entry; complete: (id: number) => void }) {
  const { reduced } = useLabPreferences();
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = layer.current;
    if (!element?.animate || reduced) { complete(entry.id); return; }
    const geometry = element.animate([
      { left: `${entry.x}px`, top: `${entry.y}px`, width: `${entry.width}px`, height: `${entry.height}px`, borderRadius: "16px" },
      { left: "0px", top: "0px", width: "1600px", height: "900px", borderRadius: "0px" },
    ], { duration: 440, easing: "cubic-bezier(.2,.72,.18,1)", fill: "forwards" });
    const fade = element.animate([
      { opacity: 1, offset: 0 }, { opacity: .72, offset: .3 },
      { opacity: .18, offset: .72 }, { opacity: 0, offset: 1 },
    ], { duration: 440, easing: "ease-out", fill: "forwards" });
    const finish = () => complete(entry.id);
    void geometry.finished.then(finish).catch(() => {});
    return () => { geometry.cancel(); fade.cancel(); };
    // The completion callback is intentionally captured for this entry only.
  }, [entry.id, reduced]);
  return <div ref={layer} className="lab-game-entry" aria-hidden="true" data-entry-id={entry.id}
    style={{ left: entry.x, top: entry.y, width: entry.width, height: entry.height }}>
    <img src={entry.source} alt="" draggable={false}/>
  </div>;
}

export function GameAmbient({ game, background, night }: { game: Game; background: string; night: boolean }) {
  const images = gameImages(game.id);
  const source = images?.hero ?? images?.cover ?? game.cover;
  if (!source) return null;
  return <div className="lab-game-ambient" aria-hidden="true" style={{ "--lab-detail-bg": background, "--lab-art-opacity": night ? .24 : .17 } as CSSProperties}>
    <img src={source} alt="" draggable={false}/>
  </div>;
}
