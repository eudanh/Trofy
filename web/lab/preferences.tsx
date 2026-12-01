import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { hapticPresets, soundPresets } from "./feedback-presets";
import type { HapticPreference, TonePreference } from "./feedback-presets";

export type MotionPreference = "on" | "reduced" | "system";
type Preferences = { motion: MotionPreference; tone: TonePreference; sound: boolean; haptics: boolean; haptic: HapticPreference };
const defaults: Preferences = { motion: "on", tone: "plim", sound: true, haptics: true, haptic: "soft" };
const key = "trofy-lab-experience-v1";
function stored(): Preferences {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return {
      motion: ["on", "reduced", "system"].includes(value?.motion) ? value.motion : defaults.motion,
      tone: Object.hasOwn(soundPresets, value?.tone) ? value.tone : defaults.tone,
      sound: typeof value?.sound === "boolean" ? value.sound : sessionStorage.getItem("trofy-lab-navigation-sound") !== "off",
      haptics: typeof value?.haptics === "boolean" ? value.haptics : defaults.haptics,
      haptic: Object.hasOwn(hapticPresets, value?.haptic) ? value.haptic : defaults.haptic,
    };
  } catch { return defaults; }
}
const Context = createContext<{ preferences: Preferences; reduced: boolean; systemReduced: boolean; update: (value: Partial<Preferences>) => void } | null>(null);

export function LabPreferences({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(stored);
  const [systemReduced, setSystemReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const reduced = preferences.motion === "reduced" || preferences.motion === "system" && systemReduced;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setSystemReduced(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.trofyMotion = reduced ? "reduced" : "on";
    return () => { delete document.documentElement.dataset.trofyMotion; };
  }, [reduced]);
  function update(value: Partial<Preferences>) {
    setPreferences(previous => {
      const next = { ...previous, ...value };
      try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* Optional PC session preference. */ }
      return next;
    });
  }
  return <Context.Provider value={{ preferences, reduced, systemReduced, update }}>{children}</Context.Provider>;
}
export function useLabPreferences() {
  const value = useContext(Context);
  if (!value) throw new Error("The PC preview requires LabPreferences");
  return value;
}
