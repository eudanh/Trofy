import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { useLabPreferences } from "./preferences";

// One camera position drives the entire row. A change of direction keeps its
// current position and velocity instead of restarting a CSS transition.
const slots = [
  { x: -260, y: 200, w: 170, h: 260, turn: 26 },
  { x: -42, y: 200, w: 190, h: 260, turn: 24 },
  { x: 153, y: 199, w: 181, h: 263, turn: 20 },
  { x: 340, y: 194, w: 226, h: 268, turn: 14 },
  { x: 565, y: 151, w: 470, h: 333, turn: 0 },
  { x: 1034, y: 194, w: 226, h: 268, turn: -14 },
  { x: 1266, y: 199, w: 181, h: 263, turn: -20 },
  { x: 1452, y: 200, w: 190, h: 260, turn: -24 },
  { x: 1660, y: 200, w: 170, h: 260, turn: -26 },
];

export function coverPlacement(delta: number) {
  const coordinate = Math.max(0, Math.min(8, delta + 4));
  const index = Math.min(7, Math.floor(coordinate));
  const fraction = coordinate - index;
  const a = slots[index], b = slots[index + 1];
  const mix = (key: keyof typeof a) => a[key] + (b[key] - a[key]) * fraction;
  return { x: mix("x"), y: mix("y"), w: mix("w"), h: mix("h"), turn: mix("turn") };
}

export function useCarouselMotion(cursor: number, signature: string, covers: RefObject<Map<string, HTMLButtonElement>>, track: RefObject<HTMLDivElement>) {
  const { reduced } = useLabPreferences();
  const state = useRef({ value: cursor, velocity: 0, signature });
  useLayoutEffect(() => {
    const row = track.current;
    if (!row) return;
    const motion = state.current;
    if (motion.signature !== signature) Object.assign(motion, { value: cursor, velocity: 0, signature });
    let frame = 0, frames = 0, lastTime = performance.now();
    function draw() {
      row!.style.transform = `translate3d(${-motion.value * 240}px,0,0)`;
      row!.dataset.scrollPosition = motion.value.toFixed(5);
      covers.current?.forEach((cover, occurrence) => {
        const delta = Number(occurrence) - motion.value;
        const placement = coverPlacement(delta);
        const strength = Math.max(0, 1 - Math.abs(delta));
        cover.style.width = `${placement.w}px`;
        cover.style.height = `${placement.h}px`;
        cover.style.transform = `translate3d(${placement.x - delta * 240}px,${placement.y}px,0) perspective(900px) rotateY(${placement.turn}deg)`;
        cover.style.opacity = String(Math.min(1, Math.max(0, 3.5 - Math.abs(delta))));
        cover.style.zIndex = String(Math.round(100 - Math.abs(delta) * 10));
        cover.style.setProperty("--lab-selection", String(strength));
        cover.style.borderRadius = `${9 + strength * 7}px`;
      });
    }
    function finish() {
      motion.value = cursor; motion.velocity = 0;
      row!.dataset.moving = "false";
      row!.dataset.lastScrollFrames = String(frames);
      draw();
    }
    function animate(now: number) {
      frames++;
      const dt = Math.min(.064, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      // Exact critically damped spring, stable across frame rates and pauses.
      const omega = 11, displacement = motion.value - cursor;
      const coefficient = motion.velocity + omega * displacement;
      const decay = Math.exp(-omega * dt);
      motion.value = cursor + (displacement + coefficient * dt) * decay;
      motion.velocity = (motion.velocity - omega * coefficient * dt) * decay;
      if (Math.abs(motion.value - cursor) < .001 && Math.abs(motion.velocity) < .015) { finish(); return; }
      draw();
      frame = requestAnimationFrame(animate);
    }
    if (reduced || Math.abs(motion.value - cursor) < .001 && Math.abs(motion.velocity) < .015) finish();
    else { row.dataset.moving = "true"; draw(); frame = requestAnimationFrame(animate); }
    return () => { cancelAnimationFrame(frame); };
  }, [cursor, signature, covers, track, reduced]);
  return state.current.signature === signature ? state.current.value : cursor;
}
