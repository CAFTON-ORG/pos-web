"use client";

import { useSyncExternalStore } from "react";
import { readPreference, savePreference } from "@/lib/consent";

/**
 * A short beep when a scan adds an item, and a low one when it doesn't, so the
 * cashier can keep their eyes on the customer. Off unless turned on: it's a
 * setting of this device (some counters are quiet), kept in its storage.
 */
const KEY = "cafton.register.sound";
const listeners = new Set<() => void>();

function read() {
  return readPreference(KEY) === "on";
}

export function setScanSound(on: boolean) {
  // Saved on the device only with consent to preferences; it applies for this visit either way.
  savePreference(KEY, on ? "on" : "off");
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useScanSound() {
  return useSyncExternalStore(subscribe, read, () => false);
}

let audio: AudioContext | null = null;

/** Plays the beep if this device has sound on. Never throws: no sound is fine. */
export function beep(kind: "ok" | "error") {
  if (!read()) return;
  try {
    audio ??= new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "square";
    tone.frequency.value = kind === "ok" ? 1800 : 220;
    const length = kind === "ok" ? 0.08 : 0.25;
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + length);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + length);
  } catch {
    // No Web Audio (or it's blocked until the page is touched): stay quiet.
  }
}
