"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { RotateCw, ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/features/auth/hooks/use-session";
import { salesService } from "@/features/register/services/sales.service";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Feedback = { kind: "format" | "missing" | "network"; text: string } | null;

/** Typing in another field (or a dialog) shouldn't be hijacked by "/". */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/**
 * Finds a sale by its receipt number: typed, or scanned off the receipt's
 * barcode (a USB scanner types the digits and presses Enter). Ignores the
 * filters, since a returned receipt can be from any day.
 *
 * Problems are said right under the field (not in a toast that vanishes).
 * Found: the field flashes and the receipt opens; not found: a small shake.
 * "/" jumps here from anywhere on the page. The field clears and stays ready,
 * so the next scan works straight away.
 */
export function ReceiptLookup({ isAdmin, onFound }: { isAdmin: boolean; onFound: (id: string) => void }) {
  const { data: session } = useSession();
  const [value, setValue] = useState("");
  const [looking, setLooking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [found, setFound] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();
  const reduce = useReducedMotion();

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function fail(next: NonNullable<Feedback>) {
    setFeedback(next);
    if (!reduce) void shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.3 } });
  }

  async function lookUp() {
    const receiptNo = value.trim().replace(/^#/, "");
    if (!receiptNo || looking) return;
    if (!/^\d+$/.test(receiptNo)) {
      fail({ kind: "format", text: "Receipt numbers are digits only, like 000123." });
      return;
    }
    setLooking(true);
    setFeedback(null);
    try {
      const sale = await salesService.getByReceiptNo(session!.accessToken, receiptNo);
      setValue("");
      setFound((n) => n + 1);
      onFound(sale.id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        fail({
          kind: "missing",
          text: `No receipt #${receiptNo.padStart(6, "0")}${isAdmin ? "" : " among your sales"}.`,
        });
      } else {
        fail({
          kind: "network",
          text: error instanceof ApiError ? error.message : "Couldn't look that up. Check your connection.",
        });
      }
    } finally {
      setLooking(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex w-full flex-col gap-1 sm:ml-auto sm:w-72">
      <motion.div animate={shake} className="relative">
        <InputGroup className={cn(feedback && "border-destructive")}>
          <InputGroupInput
            ref={inputRef}
            value={value}
            inputMode="numeric"
            placeholder="Scan or type a receipt no."
            aria-label="Find a receipt: scan its barcode or type its number"
            aria-invalid={!!feedback}
            aria-describedby={feedback ? "receipt-lookup-feedback" : undefined}
            onChange={(event) => {
              setValue(event.target.value);
              if (feedback) setFeedback(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void lookUp();
              }
              if (event.key === "Escape") {
                setValue("");
                setFeedback(null);
              }
            }}
          />
          <InputGroupAddon>{looking ? <Spinner /> : <ScanBarcode />}</InputGroupAddon>
          <InputGroupAddon align="inline-end" className="hidden sm:flex">
            <Kbd>/</Kbd>
          </InputGroupAddon>
        </InputGroup>
        {/* A soft flash over the field when a receipt is found. */}
        <AnimatePresence>
          {found > 0 && (
            <motion.span
              key={found}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-2xl bg-success/15"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence initial={false}>
        {feedback && (
          <motion.p
            id="receipt-lookup-feedback"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION.fast }}
            className="flex items-center gap-2 text-xs text-destructive"
          >
            {feedback.text}
            {feedback.kind === "network" && (
              <Button variant="link" size="xs" className="h-auto p-0 text-destructive" onClick={() => void lookUp()}>
                <RotateCw data-icon="inline-start" />
                Try again
              </Button>
            )}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
