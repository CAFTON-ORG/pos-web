"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { CircleCheck, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { formatCentavos } from "@/features/products/lib/format";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

const OTHER = "Other";

/**
 * Common reasons as one-tap chips, plus "Other" for anything else. The value
 * is the reason text itself.
 */
export function ReasonPicker({
  presets,
  value,
  onChange,
  invalid,
  id,
}: {
  presets: string[];
  value: string;
  onChange: (reason: string) => void;
  invalid?: boolean;
  id: string;
}) {
  const isPreset = presets.includes(value);
  const [other, setOther] = useState(!isPreset && value !== "");
  const selected = isPreset ? value : other ? OTHER : null;

  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        variant="outline"
        spacing={2}
        value={selected ? [selected] : []}
        onValueChange={(next) => {
          const pick = next[0];
          if (!pick) return;
          if (pick === OTHER) {
            setOther(true);
            onChange("");
          } else {
            setOther(false);
            onChange(pick);
          }
        }}
        aria-label="Reason"
        aria-invalid={invalid}
        className="flex-wrap justify-start"
      >
        {[...presets, OTHER].map((reason) => (
          <ToggleGroupItem key={reason} value={reason} size="sm" className="rounded-full px-3">
            {reason === OTHER ? "Other…" : reason}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {other && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          <Input
            id={id}
            autoFocus
            maxLength={200}
            placeholder="Say what happened"
            value={value}
            aria-invalid={invalid}
            onChange={(event) => onChange(event.target.value)}
          />
        </motion.div>
      )}
    </div>
  );
}

const HOLD_MS = 1200;

/**
 * A button that only acts after being held down (pointer, or Space/Enter),
 * for things that can't be undone. The fill grows left to right (a scaleX
 * transform); letting go early cancels.
 */
export function HoldToConfirm({
  onConfirm,
  disabled,
  children,
  className,
}: {
  onConfirm: () => void;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const fill = useAnimationControls();
  const reduce = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [holding, setHolding] = useState(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    if (disabled || holding) return;
    setHolding(true);
    void fill.start({ scaleX: 1, transition: { duration: HOLD_MS / 1000, ease: "linear" } });
    timer.current = setTimeout(() => {
      setHolding(false);
      fill.set({ scaleX: 0 });
      onConfirm();
    }, HOLD_MS);
  }

  function cancel() {
    if (!holding) return;
    clearTimeout(timer.current);
    setHolding(false);
    void fill.start({ scaleX: 0, transition: { duration: reduce ? 0 : 0.2 } });
  }

  const keyStart = (event: KeyboardEvent) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      start();
    }
  };
  const keyEnd = (event: KeyboardEvent) => {
    if (event.key === " " || event.key === "Enter") cancel();
  };

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={keyStart}
      onKeyUp={keyEnd}
      onBlur={cancel}
      className={cn("relative isolate overflow-hidden select-none", className)}
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 -z-10 bg-destructive/25"
        style={{ originX: 0 }}
        initial={{ scaleX: 0 }}
        animate={fill}
      />
      {holding ? "Keep holding…" : children}
    </Button>
  );
}

/**
 * After a refund or void: the one thing the cashier needs, big. A tick
 * scales in, then the amount to hand back counts up.
 */
export function GiveBack({
  title,
  amount,
  detail,
  onPrint,
  onDone,
}: {
  title: string;
  amount: number;
  detail?: string;
  onPrint: () => void;
  onDone: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <motion.span
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
        className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success"
      >
        <CircleCheck className="size-7" />
      </motion.span>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE, delay: 0.15 }}
        className="flex flex-col gap-1"
      >
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-sm font-medium">Give back</p>
        <AnimatedNumber value={amount} format={formatCentavos} className="text-4xl font-semibold tracking-tight" />
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </motion.div>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={onPrint}>
          <Printer data-icon="inline-start" />
          Print receipt
        </Button>
        <Button className="flex-1" autoFocus onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
