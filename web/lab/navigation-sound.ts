import { useEffect, useRef } from "react";
import { useLabPreferences } from "./preferences";
import { hapticPresets, soundPresets } from "./feedback-presets";
import type { HapticPreference, TonePreference } from "./feedback-presets";
type Actuator = { playEffect?: (type: string, params: object) => Promise<unknown>; reset?: () => Promise<unknown> };

// Browser preview only. No audio files, network requests or looping sources.
export function useNavigationSound() {
  const { preferences, update } = useLabPreferences();
  const enabled = preferences.sound;
  const context = useRef<AudioContext>();
  const lastTick = useRef(-Infinity);
  const lastPulse = useRef(-Infinity);
  const actuator = useRef<Actuator>();
  const pulseTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  function stopPulse() {
    for (const timer of pulseTimers.current) clearTimeout(timer);
    pulseTimers.current.clear();
    void actuator.current?.reset?.().catch(() => {});
    actuator.current = undefined;
  }
  useEffect(() => () => {
    void context.current?.close().catch(() => {});
    stopPulse();
  }, []);
  useEffect(() => { if (!preferences.haptics) stopPulse(); }, [preferences.haptics]);

  function prepare(preview = false) {
    if ((!enabled && !preview) || !window.AudioContext) return;
    try {
      const audio = context.current ?? (context.current = new AudioContext());
      if (audio.state === "suspended") void audio.resume().catch(() => {});
    } catch { /* Browsers without available audio still navigate normally. */ }
  }
  function prime() { prepare(); }
  function play(kind: TonePreference = preferences.tone, preview = false) {
    prepare(preview);
    const audio = context.current;
    if ((!enabled && !preview) || !audio || audio.state !== "running" || performance.now() - lastTick.current < 65) return;
    lastTick.current = performance.now();
    const start = audio.currentTime;
    const preset = soundPresets[kind];
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = preset.wave;
    tone.frequency.setValueAtTime(preset.start, start);
    tone.frequency.exponentialRampToValueAtTime(preset.end, start + preset.duration * .75);
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(preset.peak, start + .004);
    volume.gain.exponentialRampToValueAtTime(.0001, start + preset.duration - .002);
    tone.connect(volume).connect(audio.destination);
    tone.onended = () => { tone.disconnect(); volume.disconnect(); };
    tone.start(start);
    tone.stop(start + preset.duration);
  }
  function toggle() {
    update({ sound: !enabled });
  }
  function pulse(kind: HapticPreference = preferences.haptic, preview = false) {
    if ((!preferences.haptics && !preview) || !document.hasFocus() || document.hidden || performance.now() - lastPulse.current < 80) return false;
    try {
      const pad = [...navigator.getGamepads()].find(value => value?.connected);
      const motor = (pad as (Gamepad & { vibrationActuator?: Actuator }) | undefined)?.vibrationActuator;
      if (!motor?.playEffect) return false;
      lastPulse.current = performance.now();
      stopPulse();
      actuator.current = motor;
      const preset = hapticPresets[kind];
      const emit = () => {
        try {
          if (document.hidden || !document.hasFocus() || !pad || !navigator.getGamepads()[pad.index]?.connected) return;
          void motor.playEffect!("dual-rumble", { duration: preset.duration, startDelay: 0, weakMagnitude: preset.weak, strongMagnitude: 0 }).catch(() => {});
        } catch { /* A disconnected or unsupported actuator cannot block navigation. */ }
      };
      emit();
      for (let i = 1; i < preset.count; i++) {
        const timer = setTimeout(() => { pulseTimers.current.delete(timer); emit(); }, preset.interval * i);
        pulseTimers.current.add(timer);
      }
      return true;
    } catch { return false; }
  }
  return { enabled, prime, play, preview: (kind: TonePreference) => play(kind, true), pulse, toggle };
}
