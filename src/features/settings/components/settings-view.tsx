"use client";

import { useState } from "react";
import { RotateCw, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageHeader } from "@/components/shared/page-header";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { PrinterSettingsDialog } from "@/features/receipts/components/printer-settings-dialog";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { SETTINGS_TABS, StoreDetailsTabs, type SettingsTab } from "./store-details-form";

/**
 * Admin only: the store's details for receipts, its BIR registration, and how
 * it sells. The open tab is in the URL (`?tab=`), so refresh and Back keep it.
 */
export function SettingsView() {
  const { allowed } = useRequireRole("ADMIN");
  const { data: settings, isError, refetch, isRefetching } = useStoreSettings();
  const { get, update } = useUrlState();
  const tab = pick(get("tab"), SETTINGS_TABS, "store");
  const [printerOpen, setPrinterOpen] = useState(false);
  const printer = useReceiptPrinter();

  if (!allowed) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Settings"
        description="How the store appears on receipts, and how it sells."
        action={
          <Button variant="outline" onClick={() => setPrinterOpen(true)}>
            This device&apos;s printer
          </Button>
        }
      />

      {settings ? (
        <StoreDetailsTabs
          settings={settings}
          tab={tab}
          onTabChange={(next: SettingsTab) => update({ tab: next === "store" ? null : next }, { push: true })}
        />
      ) : isError ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SettingsIcon />
            </EmptyMedia>
            <EmptyTitle>Couldn&apos;t load the settings</EmptyTitle>
            <EmptyDescription>Check the connection, then try again.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" disabled={isRefetching} onClick={() => void refetch()}>
              <RotateCw data-icon="inline-start" />
              Retry
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        // In the page's shape, so it doesn't jump when the settings arrive.
        <div className="flex flex-col gap-4" aria-busy>
          <Skeleton className="h-9 w-96 max-w-full" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
            <Skeleton className="h-96" />
            <Skeleton className="h-96 w-[78mm]" />
          </div>
        </div>
      )}

      {settings && (
        <PrinterSettingsDialog
          open={printerOpen}
          onTestPrint={() => printer.print(sampleSale(settings.vatRegistered), { sample: true })}
          onOpenChange={setPrinterOpen}
        />
      )}
      {printer.printArea}
    </div>
  );
}
