"use client";

import { getShell } from "./store";

/* Loader sounds (PROMPT.md §9). Synthesised with Web Audio until CC0
   recordings are chosen in Part B (§13 Sounds; listed in BUILD_STATE.md):
   a short beep per light and an engine-launch rev at lights out.
   Autoplay is attempted; if the AudioContext stays suspended the loader is
   silent, with no prompt, and audio resumes on the first gesture. */

/** Sounds are off (owner decision, 10 December 2026: the synthesised ones
    were not good enough). Real recordings come on the main PC; set this to
    true then, and the mute button and terminal commands come back. */
export const SOUNDS: boolean = false;

let ctx: AudioContext | null = null;
let waiting = false;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    /* Where the browser says there has been no gesture yet, a context
       created now would only log an autoplay warning and stay suspended.
       Wait for the first gesture instead; the loader stays silent. */
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (activation && !activation.hasBeenActive) {
      if (!waiting) {
        waiting = true;
        const start = () => {
          waiting = false;
          context();
        };
        window.addEventListener("pointerdown", start, { once: true, capture: true });
        window.addEventListener("keydown", start, { once: true, capture: true });
      }
      return null;
    }
    ctx = new AC();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
      const resume = () => {
        ctx?.resume().catch(() => {});
      };
      window.addEventListener("pointerdown", resume, { once: true, capture: true });
      window.addEventListener("keydown", resume, { once: true, capture: true });
    }
  }
  return ctx;
}

export function primeAudio() {
  if (SOUNDS) context();
}

function ready(): AudioContext | null {
  if (!SOUNDS || getShell().muted) return null;
  const c = context();
  return c && c.state === "running" ? c : null;
}

/* Interface sounds, synthesised like the beeps: n pulses of band-passed
   noise, each `len` seconds and fading out, with equal gaps. The menu's
   radio squelch is one long pulse, the drawer's wheel gun three short ones,
   a hotspot tick one very short one. Quiet, muted with the rest, silent
   before the first gesture (ready()), and at most one every 100 ms. */
let last = -1;
export function hiss(n: number, len: number, hz: number) {
  const c = ready();
  if (!c || c.currentTime - last < 0.1) return;
  last = c.currentTime;
  const L = (c.sampleRate * len) | 0;
  const b = c.createBuffer(1, L * n * 2, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (i / L) & 1 ? 0 : (Math.random() - 0.5) * 0.5 * (1 - (i % L) / L);
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = hz;
  s.buffer = b;
  s.connect(f).connect(c.destination);
  s.start();
}

export function beep() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.18, t + 0.008);
  gain.gain.setValueAtTime(0.18, t + 0.11);
  gain.gain.linearRampToValueAtTime(0, t + 0.13);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function launchRev() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const osc2 = c.createOscillator();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  osc.type = "sawtooth";
  osc2.type = "square";
  osc.frequency.setValueAtTime(70, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.7);
  osc2.frequency.setValueAtTime(35, t);
  osc2.frequency.exponentialRampToValueAtTime(210, t + 0.7);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(400, t);
  filter.frequency.exponentialRampToValueAtTime(2400, t + 0.6);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.12, t + 0.05);
  gain.gain.setValueAtTime(0.12, t + 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gain).connect(c.destination);
  osc.start(t);
  osc2.start(t);
  osc.stop(t + 0.92);
  osc2.stop(t + 0.92);
}
