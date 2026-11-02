"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/features/auth/hooks/use-session";
import { salesService, type SalesExport, type SalesFilterParams } from "@/features/register/services/sales.service";
import { PAYMENT_LABELS, STATUS_LABELS, formatReceiptNo } from "@/features/register/types";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";

const HEADER = [
  "Receipt",
  "Date",
  "Time",
  "Cashier",
  "Items",
  "Paid by",
  "Status",
  "Subtotal",
  "Discount",
  "VAT",
  "Total",
  "Refunded",
];

/** One CSV field: quoted when it holds a comma, quote or line break. */
function field(value: string | number) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Money as plain pesos ("1245.50"), so a spreadsheet can add it up. */
const pesos = (centavos: number) => (centavos / 100).toFixed(2);

function toCsv(rows: SalesExport["rows"]) {
  const lines = rows.map((row) => {
    const at = new Date(row.createdAt);
    return [
      formatReceiptNo(row.receiptNo),
      at.toLocaleDateString("en-CA"),
      at.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" }),
      row.cashier,
      row.items,
      row.paymentMethods.map((m) => PAYMENT_LABELS[m]).join(" + "),
      STATUS_LABELS[row.status],
      pesos(row.subtotal),
      pesos(row.discount),
      pesos(row.vat),
      pesos(row.total),
      pesos(row.refunded),
    ]
      .map(field)
      .join(",");
  });
  // A BOM so Excel reads the peso sign and names as UTF-8.
  return `﻿${[HEADER.join(","), ...lines].join("\r\n")}`;
}

function download(csv: string, name: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads every sale matching the current filters (not just this page) as a
 * CSV, for bookkeeping. pos-api caps one export; past that it says so.
 */
export function ExportSalesButton({ filters, fileLabel }: { filters: SalesFilterParams; fileLabel: string }) {
  const { data: session } = useSession();
  const [state, setState] = useState<"idle" | "working" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function exportCsv() {
    setState("working");
    try {
      const result = await salesService.export(session!.accessToken, filters);
      if (result.rows.length === 0) {
        toast.info("No sales to export for these filters.");
        setState("idle");
        return;
      }
      download(toCsv(result.rows), `sales-${fileLabel}.csv`);
      if (result.truncated) {
        toast.warning(`Exported the newest ${result.rows.length.toLocaleString("en-PH")} sales. Narrow the dates to get the rest.`);
      }
      setState("done");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 2000);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't export the sales. Please try again.");
      setState("idle");
    }
  }

  return (
    <Button variant="outline" onClick={exportCsv} disabled={state === "working"} className="min-w-32">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: DURATION.fast }}
          className="flex items-center gap-1.5"
        >
          {state === "working" ? <Spinner /> : state === "done" ? <Check className="text-success" /> : <Download />}
          {state === "working" ? "Exporting…" : state === "done" ? "Downloaded" : "Export CSV"}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
