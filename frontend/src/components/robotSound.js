// Barbel Robot sounds: short tones synthesised with the Web Audio API (no audio files).
// Nothing plays before the visitor has clicked or pressed a key, and the choice to mute is remembered.
import { useSyncExternalStore } from 'react';

const KEY = 'barbel-sound';
const VOLUME = .045;
const COOLDOWN = { hover: 1600, click: 220, morph: 900 };
const listeners = new Set();
let context = null;
let unlocked = false;
let enabled = readEnabled();
const lastPlayed = {};

function readEnabled() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

function unlock() {
  unlocked = true;
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

function audio() {
  if (!unlocked || !enabled) return null;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  context ??= new Context();
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

// One soft tone: frequency glide with a quick attack and an exponential fade.
function tone(ctx, at, from, to, length, type = 'sine', level = 1) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(VOLUME * level, at + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + .02);
}

const SOUNDS = {
  // Two rising blips, about 230 ms: a friendly "hello".
  hover: (ctx, t) => { tone(ctx, t, 660, 880, .1); tone(ctx, t + .11, 880, 1180, .12); },
  // A single short chirp, about 150 ms.
  click: (ctx, t) => tone(ctx, t, 520, 780, .15, 'triangle', .9),
  // Rising sweep with a sparkle on top, about 340 ms: the role change.
  morph: (ctx, t) => { tone(ctx, t, 300, 900, .26, 'triangle', .8); tone(ctx, t + .2, 1200, 1500, .14, 'sine', .7); },
};

export function playRobotSound(kind) {
  const now = performance.now();
  if (now - (lastPlayed[kind] ?? -Infinity) < COOLDOWN[kind]) return false;
  const ctx = audio();
  if (!ctx) return false;
  lastPlayed[kind] = now;
  SOUNDS[kind](ctx, ctx.currentTime + .01);
  return true;
}

/* Hover sound for mouse pointers only; touch gets the click sound from the tap itself. */
export function hoverSound(event) {
  if (event.pointerType === 'mouse' || event.pointerType === 'pen') playRobotSound('hover');
}

export function setRobotSound(on) {
  enabled = on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* Kept for this page only. */ }
  listeners.forEach(listener => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRobotSound() {
  return useSyncExternalStore(subscribe, () => enabled);
}
