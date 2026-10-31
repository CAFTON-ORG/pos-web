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
  const [job, setJob] = useState<{ sale: Sale; reprint: boolean; sample: boolean } | null>(null);

  /** `sample`: a test print, marked so it can't pass for a receipt. */
  const print = useCallback(
    (sale: Sale, { reprint = false, sample = false } = {}) => setJob({ sale, reprint, sample }),
    [],
  );

  useEffect(() => {
    if (!job) return;
    const done = () => setJob(null);
    window.addEventListener("afterprint", done, { once: true });
    let cancelled = false;
    // Let the receipt reach the page, and its logo load, before the dialog snapshots it. A logo
    // that won't load within a couple of seconds doesn't hold the receipt up.
    const frame = requestAnimationFrame(() => {
      const images = [...document.querySelectorAll<HTMLImageElement>(".receipt-print img")];
      const loaded = Promise.all(images.map((image) => image.decode().catch(() => {})));
      const timeout = new Promise((resolve) => setTimeout(resolve, 2000));
      void Promise.race([loaded, timeout]).then(() => {
        if (!cancelled) window.print();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", done);
    };
  }, [job]);

  const printArea =
    job && settings
      ? createPortal(
          <div className="receipt-print">
            <style>{`@page { size: ${paperWidth}mm auto; margin: 3mm 0; }`}</style>
            <Receipt
              sale={job.sale}
              store={settings.store}
              paperWidth={paperWidth}
              reprint={job.reprint}
              sample={job.sample}
              className="mx-auto"
            />
          </div>,
          document.body,
        )
      : null;

  return { print, printArea, ready: !!settings };
}
