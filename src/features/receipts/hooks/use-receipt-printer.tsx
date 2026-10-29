"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import type { Sale } from "@/features/register/types";
import { Receipt } from "../components/receipt";
import { usePrinterPrefs } from "../lib/printer-prefs";

/**
 * Prints a receipt through the browser's print dialog, which works with any
 * thermal printer that has an OS driver. The receipt is rendered straight
 * under <body>; the print stylesheet (globals.css) hides everything else and
 * this sets the page to the roll's width.
 *
 * Render `printArea` once on the page, then call `print(sale)`.
 */
export function useReceiptPrinter() {
  const { data: settings } = useStoreSettings();
  const { paperWidth } = usePrinterPrefs();
  const [job, setJob] = useState<{ sale: Sale; reprint: boolean } | null>(null);

  const print = useCallback((sale: Sale, { reprint = false } = {}) => setJob({ sale, reprint }), []);

  useEffect(() => {
    if (!job) return;
    const done = () => setJob(null);
    window.addEventListener("afterprint", done, { once: true });
    // Let the receipt reach the page before the dialog snapshots it.
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", done);
    };
  }, [job]);

  const printArea =
    job && settings
      ? createPortal(
          <div className="receipt-print">
            <style>{`@page { size: ${paperWidth}mm auto; margin: 3mm 0; }`}</style>
            <Receipt sale={job.sale} store={settings.store} paperWidth={paperWidth} reprint={job.reprint} className="mx-auto" />
          </div>,
          document.body,
        )
      : null;

  return { print, printArea, ready: !!settings };
}
