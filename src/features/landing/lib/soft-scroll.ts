import { prefersStill } from "./motion-preview";

/**
 * A softened copy of the page's scroll position, for everything on the
 * landing page that moves with the scroll: it follows the real position with
 * a short ease (about 95 ms), so a mouse wheel's steps turn into a glide
 * instead of jumps. One animation frame loop runs while the soft position is
 * catching up, and stops once it has.
 *
 * Listeners get the soft position and how far it lags behind the real one
 * (`lag`, in px), so a part can place itself where it will be once the
 * scroll settles. With reduced motion (the device's or the page's preview)
 * the soft position is the real one.
 */
export type SoftScroll = { soft: number; lag: number; vh: number };
type Listener = (state: SoftScroll) => void;

const listeners = new Set<Listener>();
let soft = 0;
let frame = 0;
let last = 0;
let started = false;

function notify() {
  const y = window.scrollY;
  const state = { soft, lag: y - soft, vh: window.innerHeight };
  listeners.forEach((listener) => listener(state));
}

function tick(now: number) {
  frame = 0;
  const y = window.scrollY;
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  soft += (y - soft) * (1 - Math.exp(-dt / 95));
  if (Math.abs(y - soft) < 0.4) soft = y;
  notify();
  if (soft !== y) frame = requestAnimationFrame(tick);
}

function wake() {
  if (prefersStill()) {
    soft = window.scrollY;
    notify();
    return;
  }
  if (frame) return;
  last = 0;
  frame = requestAnimationFrame(tick);
}

function start() {
  if (started) return;
  started = true;
  soft = window.scrollY;
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", notify);
}

function stop() {
  if (!started) return;
  started = false;
  cancelAnimationFrame(frame);
  frame = 0;
  window.removeEventListener("scroll", wake);
  window.removeEventListener("resize", notify);
}

/** Calls `listener` with every new soft position (and once now); returns the unsubscribe. */
export function subscribeSoftScroll(listener: Listener): () => void {
  start();
  listeners.add(listener);
  listener({ soft, lag: window.scrollY - soft, vh: window.innerHeight });
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stop();
  };
}

/** Asks every listener to place itself again, as after a layout change. */
export function refreshSoftScroll() {
  if (started) notify();
}
