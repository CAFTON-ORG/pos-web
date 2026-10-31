"use client";

import { RotateCw, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageHeader } from "@/components/shared/page-header";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { DeviceSettings } from "./device-settings";
import { SETTINGS_TABS, StoreDetailsTabs, type SettingsTab } from "./store-details-form";

/**
 * Settings, for everyone: this device's printer and Register prefs. Admins also
 * get the store-wide tabs (its details for receipts, BIR registration, and how
 * it sells). The open tab is in the URL (`?tab=`), so refresh and Back keep it.
 */
export function SettingsView() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "ADMIN";
  const { data: settings, isError, refetch, isRefetching } = useStoreSettings();
  const { get, update } = useUrlState();
  const tab = pick(get("tab"), SETTINGS_TABS, "store");
  const printer = useReceiptPrinter();
  const testPrint = settings ? () => printer.print(sampleSale(settings.vatRegistered), { sample: true }) : undefined;

  if (!me) return null;

  if (!isAdmin) {
    // The store's own settings are an admin's; everyone sets up the device they work on.
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Settings" description="This device's printer and Register." />
        <DeviceSettings onTestPrint={testPrint} />
        {printer.printArea}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Settings" description="How the store appears on receipts, how it sells, and this device." />

      {settings ? (
        <StoreDetailsTabs
          settings={settings}
          tab={tab}
          onTabChange={(next: SettingsTab) => update({ tab: next === "store" ? null : next }, { push: true })}
          device={<DeviceSettings onTestPrint={testPrint} />}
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
            <Skeleton className="hidden h-96 w-[78mm] lg:block" />
          </div>
        </div>
      )}

      {printer.printArea}
    </div>
  );
}
