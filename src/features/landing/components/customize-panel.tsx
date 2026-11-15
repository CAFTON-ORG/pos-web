"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AppearanceSettings } from "@/features/settings/components/appearance-settings";
import { cn } from "@/lib/utils";
import { setCustomizeOpen, useCustomizeOpen } from "../lib/customize-panel";

/**
 * The landing page's Customize panel (#139): the app's own Appearance settings
 * (Settings → This device), applied to the whole page as they're picked. Same
 * store, same saved value, so the app opens looking the same after sign-in on
 * this device. Opened from the header, the floating button and the hero.
 */
export function CustomizePanel() {
  const open = useCustomizeOpen();
  return (
    <>
      <Sheet open={open} onOpenChange={setCustomizeOpen}>
        <SheetContent side="right" size="md" className="data-[side=right]:w-full">
          <SheetHeader>
            <SheetTitle className="text-lg">Customize</SheetTitle>
            <SheetDescription>Saved on this device. The app opens looking like this.</SheetDescription>
          </SheetHeader>
          <SheetBody className="py-6">
            <AppearanceSettings />
          </SheetBody>
        </SheetContent>
      </Sheet>
      <FloatingCustomizeButton hidden={open} />
    </>
  );
}

/** "Customize" for the header or the hero. */
export function CustomizeButton({
  label = "Customize",
  variant = "outline",
  size = "default",
  className,
}: {
  label?: string;
  variant?: "outline" | "ghost" | "secondary";
  size?: "default" | "lg";
  className?: string;
}) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => setCustomizeOpen(true)}
      className={cn(size === "lg" && "h-11 px-5 text-base", className)}
    >
      <Palette data-icon="inline-start" />
      {label}
    </Button>
  );
}

/** Opens the panel from running text, e.g. the footer's links. */
export function CustomizeLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Button
      variant="link"
      onClick={() => setCustomizeOpen(true)}
      className={cn("h-auto p-0 font-normal no-underline hover:no-underline", className)}
    >
      {children}
    </Button>
  );
}

/**
 * In reach at the bottom corner, clear of the phone's home bar. It steps
 * aside while the Register demo is on screen (#150), so it never sits over
 * the cart or Charge.
 */
function FloatingCustomizeButton({ hidden: panelOpen }: { hidden: boolean }) {
  const [overDemo, setOverDemo] = useState(false);
  useEffect(() => {
    const demo = document.getElementById("register");
    if (!demo) return;
    const observer = new IntersectionObserver(([entry]) => setOverDemo(entry.isIntersecting));
    observer.observe(demo);
    return () => observer.disconnect();
  }, []);
  const hidden = panelOpen || overDemo;

  return (
    <Button
      variant="outline"
      onClick={() => setCustomizeOpen(true)}
      aria-label="Customize"
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={cn(
        "fixed right-[max(16px,env(safe-area-inset-right))] bottom-[max(16px,env(safe-area-inset-bottom))] z-40 h-[44px] rounded-full bg-background/90 px-[16px] text-[14px] shadow-lg backdrop-blur transition-opacity duration-200 motion-reduce:transition-none print:hidden",
        hidden && "pointer-events-none opacity-0",
      )}
    >
      <Palette data-icon="inline-start" className="size-[16px]" />
      <span className="hidden sm:inline">Customize</span>
    </Button>
  );
}
