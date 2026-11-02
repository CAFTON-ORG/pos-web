"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DURATION } from "@/lib/motion";

/**
 * "Print test receipt", then a ✓ for a moment so it's clear it went to the
 * printer (the same as Reprint on a receipt). Printing starts on the click;
 * only the confirmation animates.
 */
export function PrintTestButton({
  onPrint,
  ...props
}: { onPrint: () => void } & Omit<ComponentProps<typeof Button>, "onClick" | "children">) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Button
      variant="outline"
      {...props}
      disabled={props.disabled || state === "sending"}
      onClick={() => {
        onPrint();
        setState("sending");
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          setState("sent");
          timer.current = setTimeout(() => setState("idle"), 1500);
        }, 600);
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: DURATION.fast }}
          className="flex items-center gap-1.5"
        >
          {state === "sending" ? <Spinner /> : state === "sent" ? <Check /> : <Printer />}
          {state === "sending" ? "Printing…" : state === "sent" ? "Sent to printer" : "Print test receipt"}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
