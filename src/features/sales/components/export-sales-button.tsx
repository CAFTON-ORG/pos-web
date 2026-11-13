"use client";

import { toast } from "sonner";
import { FileDown } from "lucide-react";
import { useSession } from "@/features/auth/hooks/use-session";
import { salesService, type SalesExport, type SalesFilterParams } from "@/features/register/services/sales.service";
import { PAYMENT_LABELS, STATUS_LABELS, formatReceiptNo } from "@/features/register/types";
import { ExportMenu } from "@/features/reports/components/export-menu";
import { table, type ExportFilter, type ReportExport } from "@/features/reports/lib/report-export";

const HEADER = [
  "Receipt",
  "Date",
  "Time",
  "Cashier",
  "Customer",
  "Location",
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
      row.customer ?? "",
      row.location,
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

/** The same rows as the CSV, for Excel, PDF and print. */
function toReport(rows: SalesExport["rows"], truncated: boolean): ReportExport {
  const sum = (key: "subtotal" | "discount" | "vat" | "total" | "refunded") => rows.reduce((t, r) => t + r[key], 0);
  return {
    title: "Sales transactions",
    summary: `${rows.length.toLocaleString("en-PH")} sales`,
    orientation: "landscape",
    tables: [
      table({
        rows,
        columns: [
          { header: "Receipt", value: (r) => formatReceiptNo(r.receiptNo) },
          { header: "Date", type: "datetime", value: (r) => r.createdAt },
          { header: "Cashier", value: (r) => r.cashier },
          { header: "Customer", value: (r) => r.customer ?? "" },
          { header: "Location", value: (r) => r.location },
          { header: "Items", type: "number", value: (r) => r.items },
          { header: "Paid by", value: (r) => r.paymentMethods.map((m) => PAYMENT_LABELS[m]).join(" + ") },
          { header: "Status", value: (r) => STATUS_LABELS[r.status] },
          { header: "Subtotal", type: "money", value: (r) => r.subtotal },
          { header: "Discount", type: "money", value: (r) => r.discount },
          { header: "VAT", type: "money", value: (r) => r.vat },
          { header: "Total", type: "money", value: (r) => r.total },
          { header: "Refunded", type: "money", value: (r) => r.refunded },
        ],
        total: [
          "Total",
          ...Array<null>(7).fill(null),
          sum("subtotal"),
          sum("discount"),
          sum("vat"),
          sum("total"),
          sum("refunded"),
        ],
      }),
    ],
    notes: truncated ? ["Only the newest sales fit in one export: narrow the dates to get the rest."] : undefined,
  };
}

/**
 * Exports every sale matching the current filters (not just this page): CSV
 * for bookkeeping, or Excel, PDF and print through the shared export menu.
 * pos-api caps one export; past that it says so.
 */
export function ExportSalesButton({
  filters,
  fileLabel,
  describe,
}: {
  filters: SalesFilterParams;
  fileLabel: string;
  /** The filters on, for the export's header ("Period: Last 7 days"). */
  describe: ExportFilter[];
}) {
  const { data: session } = useSession();

  async function load() {
    const result = await salesService.export(session!.accessToken, filters);
    if (result.truncated && result.rows.length > 0) {
      toast.warning(`Exported the newest ${result.rows.length.toLocaleString("en-PH")} sales. Narrow the dates to get the rest.`);
    }
    return result;
  }

  return (
    <ExportMenu
      filters={describe}
      report={async () => {
        const result = await load();
        return toReport(result.rows, result.truncated);
      }}
      extra={[
        {
          key: "csv",
          label: "CSV",
          icon: FileDown,
          run: async () => {
            const result = await load();
            if (result.rows.length === 0) {
              toast.info("No sales to export for these filters.");
              return;
            }
            download(toCsv(result.rows), `sales-${fileLabel}.csv`);
          },
        },
      ]}
    />
  );
}
