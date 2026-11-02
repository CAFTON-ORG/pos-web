"use client";

import { AnimatePresence, motion } from "motion/react";
import { RotateCw, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageHeader } from "@/components/shared/page-header";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { useMe } from "@/features/auth/hooks/use-me";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { DURATION, EASE } from "@/lib/motion";
import { DeviceSettings } from "./device-settings";
import { SETTINGS_TABS, StoreDetailsTabs, type SettingsTab } from "./store-details-form";

const crossFade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATION.base, ease: EASE } },
  exit: { opacity: 0, transition: { duration: DURATION.fast } },
};

/**
 * Settings, for everyone: this device's printer and Register prefs. Admins also
 * get the store-wide tabs (its details for receipts, BIR registration, and how
 * it sells). The open tab is in the URL (`?tab=`), so refresh and Back keep it.
 *
 * Motion: the header, then the tabs and the open tab's content come in one
 * after another; the skeleton cross-fades into the content.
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
      <Stagger className="flex flex-col gap-4">
        <StaggerItem>
          <PageHeader title="Settings" description="This device's printer and Register." />
        </StaggerItem>
        <StaggerItem>
          <DeviceSettings onTestPrint={testPrint} />
        </StaggerItem>
        {printer.printArea}
      </Stagger>
    );
  }

  return (
    <Stagger className="flex flex-col gap-4">
      <StaggerItem>
        <PageHeader title="Settings" description="How the store appears on receipts, how it sells, and this device." />
      </StaggerItem>

      <StaggerItem>
        <AnimatePresence mode="wait" initial={false}>
          {settings ? (
            <motion.div key="content" {...crossFade}>
              <StoreDetailsTabs
                settings={settings}
                tab={tab}
                onTabChange={(next: SettingsTab) => update({ tab: next === "store" ? null : next }, { push: true })}
                device={<DeviceSettings onTestPrint={testPrint} />}
              />
            </motion.div>
          ) : isError ? (
            <motion.div key="error" {...crossFade}>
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
                    {isRefetching ? <Spinner data-icon="inline-start" /> : <RotateCw data-icon="inline-start" />}
                    {isRefetching ? "Trying again…" : "Retry"}
                  </Button>
                </EmptyContent>
              </Empty>
            </motion.div>
          ) : (
            // In the page's shape, so it doesn't jump when the settings arrive.
            <motion.div key="loading" {...crossFade} className="flex flex-col gap-4" aria-busy>
              <Skeleton className="h-9 w-96 max-w-full" />
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
                <Skeleton className="h-96" />
                <Skeleton className="hidden h-96 w-[78mm] lg:block" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </StaggerItem>

      {printer.printArea}
    </Stagger>
  );
}
