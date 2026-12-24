"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotionConfig } from "motion/react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEVICE_SHOTS, PHONE_MEDIA, REGISTER_DEMO, TABLET_MEDIA } from "../lib/screenshots";
import { Shot } from "./landing-frame";

type Device = "phone" | "tablet" | "desktop";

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
 * reduced motion, which keeps the still. It plays only while on screen, and a
 * small button pauses it, since it loops for longer than five seconds.
 */
export function RegisterDemo({
  className,
  sizes,
  preload,
}: {
  className?: string;
  sizes: string;
  preload?: boolean;
}) {
  const still = useReducedMotionConfig() ?? false;
  const device = useSyncExternalStore(subscribe, currentDevice, () => null);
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

  if (!device || still) {
    return <Shot shot={DEVICE_SHOTS.register} sizes={sizes} preload={preload} className={className} />;
  }

  const demo = REGISTER_DEMO[device];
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
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        aria-label={paused ? "Play the Register demo" : "Pause the Register demo"}
        aria-pressed={paused}
        onClick={() => setPaused((value) => !value)}
        // On the frame's corner rather than over the screen, where it would cover the cart total.
        className="absolute right-0 bottom-0 translate-x-1/2 translate-y-1/2 rounded-full shadow-md"
      >
        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
      </Button>
    </div>
  );
}
