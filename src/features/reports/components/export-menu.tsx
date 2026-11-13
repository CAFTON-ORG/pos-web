"use client";

import { Fragment, createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText, Printer, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { ApiError } from "@/lib/api/client";
import { downloadExcel, type ExportFilter, type ExportMeta, type ReportExport } from "../lib/report-export";
import { PrintReport } from "./print-report";

/** The filters a report page has on, for the header of whatever its reports export. */
const ExportFiltersContext = createContext<ExportFilter[]>([]);

/** Wrap a report page so every ExportMenu in it prints the page's filters in its header. */
export function ExportFilters({ filters, children }: { filters: ExportFilter[]; children: ReactNode }) {
  return <ExportFiltersContext.Provider value={filters}>{children}</ExportFiltersContext.Provider>;
}

type Job = "excel" | "pdf" | "print" | string;

/**
 * Export for a report or list: Excel (.xlsx), PDF and Print, all from the
 * same rows and totals the screen shows. PDF is the browser's print dialog
 * ("Save as PDF"): no PDF library to ship. Extra items (Sales' CSV) go first.
 *
 * `report` may load what it exports (a whole list rather than the page shown).
 */
export function ExportMenu({
  report,
  filters: own,
  extra = [],
  disabled,
  label = "Export",
}: {
  report: () => ReportExport | Promise<ReportExport | null> | null;
  filters?: ExportFilter[];
  extra?: { key: string; label: string; icon: LucideIcon; run: () => Promise<void> }[];
  disabled?: boolean;
  label?: string;
}) {
  const context = useContext(ExportFiltersContext);
  const filters = own ?? context;
  const { data: settings } = useStoreSettings();
  const { data: me } = useMe();
  const [working, setWorking] = useState<Job | null>(null);
  const [printing, setPrinting] = useState<{ report: ReportExport; meta: ExportMeta; pdf: boolean } | null>(null);

  const meta = (): ExportMeta => ({
    storeName: settings?.store.name ?? "",
    logoUrl: settings?.store.logoUrl,
    generatedBy: me?.name,
    generatedAt: new Date(),
  });

  async function run(job: Job, action: () => Promise<void>) {
    setWorking(job);
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't export this. Please try again.");
    } finally {
      setWorking(null);
    }
  }

  const load = async () => {
    const r = await report();
    if (!r || r.tables.every((t) => t.rows.length === 0)) {
      toast.info("Nothing to export for these filters.");
      return null;
    }
    return r;
  };

  const excel = () =>
    run("excel", async () => {
      const r = await load();
      if (r) await downloadExcel(r, filters, meta());
    });

  const print = (pdf: boolean) =>
    run(pdf ? "pdf" : "print", async () => {
      const r = await load();
      if (!r) return;
      if (pdf) toast.info("In the print dialog, choose “Save as PDF” as the printer.");
      setPrinting({ report: r, meta: meta(), pdf });
    });

  // Once the printout is on the page (and its logo loaded, or given up on), open the dialog; clear it after.
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done, { once: true });
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const images = [...document.querySelectorAll<HTMLImageElement>(".report-print img")];
      const loaded = Promise.all(images.map((image) => image.decode().catch(() => {})));
      void Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 2000))]).then(() => {
        if (!cancelled) window.print();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const items: { key: Job; label: string; icon: LucideIcon; onClick: () => void }[] = [
    ...extra.map((e) => ({ key: e.key, label: e.label, icon: e.icon, onClick: () => void run(e.key, e.run) })),
    { key: "excel", label: "Excel (.xlsx)", icon: FileSpreadsheet, onClick: () => void excel() },
    { key: "pdf", label: "PDF", icon: FileText, onClick: () => void print(true) },
    { key: "print", label: "Print", icon: Printer, onClick: () => void print(false) },
  ];

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm" disabled={disabled || !!working} className="print:hidden">
              {working ? <Spinner data-icon="inline-start" /> : <Download data-icon="inline-start" />}
              {working ? "Exporting…" : label}
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-44">
          {items.map((item, i) => (
            <Fragment key={item.key}>
              {/* Print last, apart: it doesn't download anything. */}
              {i === items.length - 1 && <DropdownMenuSeparator />}
              <DropdownMenuItem onClick={item.onClick}>
                <item.icon />
                {item.label}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {printing &&
        createPortal(<PrintReport report={printing.report} filters={filters} meta={printing.meta} />, document.body)}
    </>
  );
}
