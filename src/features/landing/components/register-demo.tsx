"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotionConfig } from "motion/react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEVICE_SHOTS, PHONE_MEDIA, REGISTER_DEMO, TABLET_MEDIA } from "../lib/screenshots";
import { Shot } from "./landing-frame";

type Device = "phone" | "tablet" | "desktop";

/** The progress ring's circumference (r = 16 in a 36 box). */
const RING = 2 * Math.PI * 16;

function subscribe(onChange: () => void) {
  const queries = [PHONE_MEDIA, TABLET_MEDIA].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
}

function currentDevice(): Device {
  if (window.matchMedia(PHONE_MEDIA).matches) return "phone";
  if (window.matchMedia(TABLET_MEDIA).matches) return "tablet";
  return "desktop";
}

/**
 * The Register in use: a short silent loop of products being tapped into a
 * sale, recorded at the visitor's kind of screen (phone, tablet or desktop,
 * the same breakpoints as `Shot`).
 *
 * The server and the first render draw the still Register screenshots, so the
 * markup always agrees and nothing moves before hydration. Then the video for
 * this screen takes over, unless the device (or the page's preview) asks for
 * reduced motion, which keeps the still. It opens on the app's loading screen,
 * then products are tapped into a sale. A "Live demo" tag and a progress ring
 * on the pause button make plain it's moving. It plays only while on screen,
 * and the button pauses it, since it loops for longer than five seconds.
 */
export function RegisterDemo({
  className,
  sizes,
  preload,
  only,
  controlsInside,
  bare,
}: {
  className?: string;
  sizes: string;
  preload?: boolean;
  /** Always this device's recording, whatever the screen: for a frame that's only drawn at one size. */
  only?: Device;
  /** The tag and the pause button inside the screen's corners, for a frame that clips what's outside it. */
  controlsInside?: boolean;
  /** Just the loop: no "Live demo" tag and no pause button (the hero). */
  bare?: boolean;
}) {
  const still = useReducedMotionConfig() ?? false;
  const screen = useSyncExternalStore(subscribe, currentDevice, () => null);
  const device = screen && (only ?? screen);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [device, still]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (onScreen && !paused) {
      // Autoplay of a muted video can still be refused (data saver); the poster then stays.
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [onScreen, paused, device]);

  // The ring around the pause button follows the loop, so it reads as a video
  // that's playing rather than a still. Drawn straight onto the circle, without
  // re-rendering, once a frame.
  const ringRef = useRef<SVGCircleElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const video = videoRef.current;
      const ring = ringRef.current;
      if (video && ring && video.duration) {
        ring.style.strokeDashoffset = String(RING * (1 - video.currentTime / video.duration));
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [device, still]);

  if (!device || still) {
    return (
      <Shot
        shot={only === "desktop" ? DEVICE_SHOTS.register.desktop : DEVICE_SHOTS.register}
        sizes={sizes}
        preload={preload}
        className={className}
      />
    );
  }

  const demo = REGISTER_DEMO[device];
  if (bare) {
    return (
      <video
        key={device}
        ref={videoRef}
        src={demo.src}
        poster={demo.poster}
        width={demo.width}
        height={demo.height}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={REGISTER_DEMO.alt}
        className={cn("block", className)}
      />
    );
  }
  return (
    <div className="relative">
      <video
        key={device}
        ref={videoRef}
        src={demo.src}
        poster={demo.poster}
        width={demo.width}
        height={demo.height}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={REGISTER_DEMO.alt}
        className={cn("block", className)}
      />
      {/* A "Live demo" tag above the screen, so it's plain this is the app in motion. */}
      <p
        aria-hidden
        className={cn(
          "absolute flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-foreground uppercase shadow-md",
          controlsInside ? "top-3 left-3" : "-top-1.5 left-1/2 -translate-x-1/2 -translate-y-full",
        )}
      >
        <span className="relative flex size-2">
          {!paused && <span className="absolute inset-0 animate-ping rounded-full bg-destructive/60" />}
          <span className={cn("relative size-2 rounded-full", paused ? "bg-muted-foreground" : "bg-destructive")} />
        </span>
        {paused ? "Demo paused" : "Live demo"}
      </p>
      <Button
        type="button"
        size="icon"
        variant="secondary"
        aria-label={paused ? "Play the Register demo" : "Pause the Register demo"}
        aria-pressed={paused}
        onClick={() => setPaused((value) => !value)}
        // On the frame's corner rather than over the screen, where it would cover the cart total.
        className={cn(
          "absolute rounded-full shadow-lg",
          controlsInside ? "right-3 bottom-3" : "right-0 bottom-0 translate-x-1/2 translate-y-1/2",
        )}
      >
        {/* How far through the loop it is. */}
        <svg aria-hidden viewBox="0 0 36 36" className="pointer-events-none absolute inset-0 size-full -rotate-90">
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.5" className="stroke-foreground/15" />
          <circle
            ref={ringRef}
            cx="18"
            cy="18"
            r="16"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING}
            className="stroke-foreground"
          />
        </svg>
        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
      </Button>
    </div>
  );
}
