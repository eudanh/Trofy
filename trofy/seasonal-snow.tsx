import { memo, useEffect, useState } from "react";
import { Circle, Image, Path, Svg, View, motion } from "@ps5-react/core";
import { useExperience } from "./experience";
import { motionOffset } from "./selection";
import snowFlake from "./assets/snow-flake.png";
import snowBokeh from "./assets/snow-bokeh.png";
import snowCrystal from "./assets/snow-crystal.png";

type FlakeKind = 0 | 1 | 2; // 0 = floco macio, 1 = bokeh, 2 = cristal azul clarinho

interface TileFlake {
  x: number;
  y: number;
  size: number;
  kind: FlakeKind;
  opacity: number;
}

interface AmbientFlake extends TileFlake {
  id: number;
  duration: number;
}

function makeAmbientFlakes(): AmbientFlake[] {
  let s = 101;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const list: AmbientFlake[] = [];
  // 22 flocos individuais (cada um com bounding box ~10-26px = ~0.5% da tela dirty por frame,
  // usando apenas 22 dos 64 slots de animação do PS5 em vez de 3 cortinas 1600x1800).
  const specs: readonly [number, FlakeKind, number, number, number, number, number][] = [
    [9, 0, 8,  11, 0.72, 13.0, 16.0],
    [8, 0, 12, 15, 0.82, 9.5,  12.0],
    [5, 1, 20, 26, 0.42, 7.4,  9.2],
  ];
  let id = 0;
  for (const [count, kind, minSize, maxSize, opacity, minDur, maxDur] of specs) {
    for (let i = 0; i < count; i++) {
      list.push({
        id: id++,
        x: Math.round(20 + rand() * 1540),
        y: Math.round(rand() * 880),
        size: Math.round(minSize + rand() * (maxSize - minSize)),
        kind,
        opacity,
        duration: Math.round((minDur + rand() * (maxDur - minDur)) * 10) / 10,
      });
    }
  }
  return list;
}

const AMBIENT_FLAKES: readonly AmbientFlake[] = makeAmbientFlakes();

// 4 camadas de nevasca (140 flocos no total!) com densidade natural:
// bem cheia no começo (parte inferior da cortina) e cada vez mais rala lá em cima (sem corte seco!).
function makeBurstLayer(seedStart: number): TileFlake[] {
  let s = seedStart;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const list: TileFlake[] = [];
  // 35 flocos por camada (4 camadas = 140 flocos usando apenas 4 slots de animação!)
  for (let i = 0; i < 35; i++) {
    // Distribuição com cauda suave: 20 densos (y=1100..1780), 10 médios (y=500..1100), 5 esparsos (y=20..500)
    const y = i < 20
      ? Math.round(1100 + rand() * 680)
      : i < 30
        ? Math.round(500 + rand() * 600)
        : Math.round(20 + rand() * 480);
    const kind: FlakeKind = i % 2 === 0 ? 2 : i % 5 === 1 ? 1 : 0; // metade são cristais azul-clarinho!
    const size = kind === 2 ? Math.round(16 + rand() * 14) : kind === 1 ? Math.round(22 + rand() * 12) : Math.round(10 + rand() * 6);
    const opacity = kind === 2 ? 0.88 : kind === 1 ? 0.45 : 0.82;
    list.push({ x: Math.round(rand() * 1560), y, size, kind, opacity });
  }
  return list;
}

const BURST_LAYERS: readonly { id: number; duration: number; flakes: TileFlake[] }[] = [
  { id: 0, duration: 9.2,  flakes: makeBurstLayer(1101) },
  { id: 1, duration: 10.6, flakes: makeBurstLayer(2202) },
  { id: 2, duration: 12.0, flakes: makeBurstLayer(3303) },
  { id: 3, duration: 13.4, flakes: makeBurstLayer(4404) },
];

function spriteFor(kind: FlakeKind) {
  return kind === 2 ? snowCrystal : kind === 1 ? snowBokeh : snowFlake;
}

const DriftingFlake = memo(function DriftingFlake({ flake, animate }: { flake: AmbientFlake; animate: boolean }) {
  const [cycle, setCycle] = useState(0);
  const startY = cycle === 0 ? flake.y : -flake.size;
  const endY = 920;
  const fullDist = endY + flake.size;
  const legDuration = cycle === 0
    ? Math.max(0.4, flake.duration * ((endY - startY) / fullDist))
    : flake.duration;

  useEffect(() => {
    if (!animate) return;
    const timer = setTimeout(() => setCycle(c => c + 1), Math.round(legDuration * 1000));
    return () => clearTimeout(timer);
  }, [cycle, animate, legDuration]);

  if (!animate) {
    return (
      <View style={{ position: "absolute", left: flake.x, top: flake.y, width: flake.size, height: flake.size, opacity: flake.opacity, pointerEvents: "none" }}>
        <Image source={spriteFor(flake.kind)} resizeMode="contain" style={{ width: flake.size, height: flake.size }} />
      </View>
    );
  }

  return (
    <motion.View
      key={cycle}
      initial={{ y: motionOffset(startY) }}
      animate={{ y: motionOffset(endY) }}
      transition={{ type: "tween", duration: legDuration, ease: "linear" }}
      style={{ position: "absolute", left: flake.x, top: 0, width: flake.size, height: flake.size, opacity: flake.opacity, pointerEvents: "none" }}
    >
      <Image source={spriteFor(flake.kind)} resizeMode="contain" style={{ width: flake.size, height: flake.size }} />
    </motion.View>
  );
});

// Gorro pequeno e inclinado de lado, apoiado só na pontinha superior esquerda do "T" de Trofy.
export function SantaHat() {
  return (
    <View style={{ position: "absolute", left: 22, top: 10, width: 34, height: 24, pointerEvents: "none", zIndex: 8 }}>
      <Svg width={34} height={24} viewBox="0 0 34 24">
        <Path d="M27 16 C24 5 14 1 6 7 C4 9 3 11 3 13 L8 13 C11 10 14 12 12 19 Z" fill="#D9383A" />
        <Path d="M13 4 C8 4 4 8 3 13 L7 13 C8 9 11 7 15 6 Z" fill="#B42325" />
        <Path d="M10.5 18.8 L26.8 13.8 A2.5 2.5 0 0 1 28.3 18.6 L12.0 23.6 A2.5 2.5 0 0 1 10.5 18.8 Z" fill="#FFFFFF" stroke="#D2DCEB" strokeWidth={0.9} />
        <Circle cx={4.2} cy={13.2} r={3.2} fill="#FFFFFF" stroke="#D2DCEB" strokeWidth={0.9} />
      </Svg>
    </View>
  );
}

export const SeasonalSnow = memo(function SeasonalSnow({ active }: { active: boolean }) {
  const { preferences } = useExperience();
  const [burstId, setBurstId] = useState(0);
  const enabled = active && preferences.holidayTheme;
  const animate = preferences.motion;

  useEffect(() => {
    if (!enabled || !animate) return;
    const poll = setInterval(() => {
      try {
        if ((globalThis.__trofyFeedback?.takeShake?.() ?? 0) > 0) setBurstId(id => id + 1);
      } catch {}
    }, 150);
    return () => clearInterval(poll);
  }, [enabled, animate]);

  useEffect(() => {
    if (burstId <= 0) return;
    const clear = setTimeout(() => setBurstId(0), 13800);
    return () => clearTimeout(clear);
  }, [burstId]);

  if (!enabled) return null;
  return (
    <View style={{ position: "absolute", left: 0, top: 0, width: 1600, height: 900, pointerEvents: "none", zIndex: 35, overflow: "hidden" }}>
      {AMBIENT_FLAKES.map(flake => (
        <DriftingFlake key={flake.id} flake={flake} animate={animate} />
      ))}
      {burstId > 0 && animate ? BURST_LAYERS.map(layer => (
        <motion.View
          key={`burst-${burstId}-${layer.id}`}
          initial={{ y: motionOffset(-1800) }}
          animate={{ y: motionOffset(920) }}
          transition={{ type: "tween", duration: layer.duration, ease: "linear" }}
          style={{ position: "absolute", left: 0, top: 0, width: 1600, height: 1800, pointerEvents: "none" }}
        >
          {layer.flakes.map((f, i) => (
            <View key={i} style={{ position: "absolute", left: f.x, top: f.y, width: f.size, height: f.size, opacity: f.opacity, pointerEvents: "none" }}>
              <Image source={spriteFor(f.kind)} resizeMode="contain" style={{ width: f.size, height: f.size }} />
            </View>
          ))}
        </motion.View>
      )) : null}
    </View>
  );
});
