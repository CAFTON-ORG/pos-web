"use client";

import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { StoreProfile } from "@/features/products/types";
import { Receipt, type ReceiptPart } from "@/features/receipts/components/receipt";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import { SAMPLE_KINDS, SAMPLE_LABELS, sampleSale, type SampleKind } from "@/features/receipts/lib/sample-sale";
import type { Sale } from "@/features/register/types";
import type { StoreFormValues } from "./store-details-form";

const blankToNull = (value: string | undefined) => (value ?? "").trim() || null;

/**
 * The receipt as the edits so far would print it, on this device's roll or the
 * other, for one of a few made-up sales. Shown beside the form on wide screens
 * and in a sheet on smaller ones; both are this.
 */
export function ReceiptPreview({
  control,
  store,
  logo,
  vatRegistered,
  highlight,
  onTestPrint,
}: {
  control: Control<StoreFormValues>;
  store: StoreProfile;
  logo: { fileId: string | null; url: string | null };
  vatRegistered: boolean;
  /** The part being edited, outlined and scrolled into view. */
  highlight: ReceiptPart | null;
  /** Prints the sale shown with the details as edited, on this device's printer. */
  onTestPrint: (sale: Sale, store: StoreProfile) => void;
}) {
  const values = useWatch({ control });
  // Starts at this device's roll; the other width is a tap away, since other registers may use it.
  const devicePaper = usePrinterPrefs().paperWidth;
  const [previewWidth, setPreviewWidth] = useState<58 | 80 | null>(null);
  const paperWidth = previewWidth ?? devicePaper;
  const [kind, setKind] = useState<SampleKind>("simple");
  const receiptRef = useRef<HTMLDivElement>(null);

  const preview: StoreProfile = {
    ...store,
    name: values.name?.trim() || store.name,
    address: blankToNull(values.address),
    tin: blankToNull(values.tin),
    phone: blankToNull(values.phone),
    receiptHeader: blankToNull(values.receiptHeader),
    receiptFooter: blankToNull(values.receiptFooter),
    invoiceTitle: blankToNull(values.invoiceTitle),
    machineId: blankToNull(values.machineId),
    serialNo: blankToNull(values.serialNo),
    ptuNo: blankToNull(values.ptuNo),
    ptuDateIssued: blankToNull(values.ptuDateIssued),
    providerDetails: blankToNull(values.providerDetails),
    invoiceNotice: blankToNull(values.invoiceNotice),
    showZeroRated: values.showZeroRated ?? store.showZeroRated,
    logoFileId: logo.fileId,
    logoUrl: logo.url,
  };
  const sale = sampleSale(vatRegistered, kind);

  // Brings the part being edited into view when the receipt is taller than the panel.
  useEffect(() => {
    receiptRef.current?.querySelector("[data-highlighted]")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlight]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Preview</span>
        <ToggleGroup
          variant="outline"
          size="sm"
          spacing={0}
          value={[String(paperWidth)]}
          onValueChange={(value) => value[0] && setPreviewWidth(value[0] === "58" ? 58 : 80)}
          aria-label="Preview paper width"
        >
          <ToggleGroupItem value="58" className="px-2 pointer-coarse:h-10">
            58 mm
          </ToggleGroupItem>
          <ToggleGroupItem value="80" className="px-2 pointer-coarse:h-10">
            80 mm
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={0}
        value={[kind]}
        onValueChange={(value) => value[0] && setKind(value[0] as SampleKind)}
        aria-label="Sample sale"
        className="w-full"
      >
        {SAMPLE_KINDS.map((k) => (
          <ToggleGroupItem key={k} value={k} className="flex-1 px-1.5 text-xs pointer-coarse:h-10">
            {SAMPLE_LABELS[k]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div ref={receiptRef} className="flex justify-center rounded-lg bg-muted p-4">
        <Receipt
          sale={sale}
          store={preview}
          paperWidth={paperWidth}
          highlight={highlight}
          className="p-3 shadow-sm"
        />
      </div>
      <Button variant="outline" className="pointer-coarse:h-11" onClick={() => onTestPrint(sale, preview)}>
        <Printer data-icon="inline-start" />
        Print test receipt
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Prints this sample, edits included, on this device&apos;s {devicePaper} mm printer.
      </p>
    </div>
  );
}
