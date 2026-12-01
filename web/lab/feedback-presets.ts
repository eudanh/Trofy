// Temporary PC tuning choices. The final product will retain the chosen default.
export const soundPresets = {
  plim: { label: "Plim", start: 1050, end: 730, duration: .06, peak: .035, wave: "sine" },
  touch: { label: "Toque", start: 510, end: 250, duration: .045, peak: .045, wave: "sine" },
  click: { label: "Clique", start: 1700, end: 800, duration: .025, peak: .018, wave: "triangle" },
  wood: { label: "Estalo", start: 260, end: 140, duration: .032, peak: .045, wave: "triangle" },
  crystal: { label: "Cristal", start: 1480, end: 1980, duration: .075, peak: .025, wave: "sine" },
} as const;
export const hapticPresets = {
  feather: { label: "Pluma", weak: .06, duration: 35, count: 1, interval: 0 },
  tick: { label: "Toque", weak: .09, duration: 40, count: 1, interval: 0 },
  soft: { label: "Pulso", weak: .12, duration: 45, count: 1, interval: 0 },
  double: { label: "Duplo", weak: .10, duration: 24, count: 2, interval: 42 },
  texture: { label: "Trio", weak: .14, duration: 20, count: 3, interval: 36 },
} as const;
export type TonePreference = keyof typeof soundPresets;
export type HapticPreference = keyof typeof hapticPresets;
