"use client";

import { Printer } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { savePrinterPrefs, usePrinterPrefs } from "../lib/printer-prefs";

/** This device's receipt printer: roll width and whether to print every sale. */
export function PrinterSettingsDialog({
  open,
  onTestPrint,
  onOpenChange,
}: {
  open: boolean;
  /** Prints a sample receipt, to check the roll width and alignment without making a sale. */
  onTestPrint?: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Receipt printer</DialogTitle>
          <DialogDescription>Saved on this device only. Each register can have its own printer.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <PrinterPrefsFields />
        </DialogBody>
        <DialogFooter>
          {onTestPrint && (
            <Button variant="outline" className="sm:mr-auto" onClick={onTestPrint}>
              <Printer data-icon="inline-start" />
              Print test receipt
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * This device's printer prefs, saved as they change. One component for the
 * Register's Printer dialog and Settings' This device tab, so the two never disagree.
 */
export function PrinterPrefsFields() {
  const prefs = usePrinterPrefs();
  return (
    <div className="flex flex-col gap-5">
      <Field>
        <FieldLabel>Paper width</FieldLabel>
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[String(prefs.paperWidth)]}
          onValueChange={(value) =>
            value[0] && savePrinterPrefs({ ...prefs, paperWidth: value[0] === "58" ? 58 : 80 })
          }
          aria-label="Paper width"
        >
          <ToggleGroupItem value="58" className="px-3">
            58 mm
          </ToggleGroupItem>
          <ToggleGroupItem value="80" className="px-3">
            80 mm
          </ToggleGroupItem>
        </ToggleGroup>
        <FieldDescription>Check the roll in your printer. 80 mm is the usual counter size.</FieldDescription>
      </Field>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="auto-print">Print every sale</FieldLabel>
          <FieldDescription>Open the print dialog as soon as a sale is complete.</FieldDescription>
        </FieldContent>
        <Switch
          id="auto-print"
          checked={prefs.autoPrint}
          onCheckedChange={(checked) => savePrinterPrefs({ ...prefs, autoPrint: !!checked })}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        Tip: in the print dialog choose the receipt printer, set margins to None and turn off headers and footers.
        Most browsers remember this for next time.
      </p>
    </div>
  );
}
