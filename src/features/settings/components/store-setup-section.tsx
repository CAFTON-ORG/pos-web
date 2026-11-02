"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { useSession } from "@/features/auth/hooks/use-session";
import { catalogKey } from "@/features/products/hooks/use-products";
import { formatDateTime } from "@/features/products/lib/format";
import type { StoreSettings, StoreSetup } from "@/features/products/types";
import { settingsService } from "../services/settings.service";

type Key = keyof StoreSetup;

/** What each switch does, and what turning it on or off will change: said before it's changed. */
const SWITCHES: Record<Key, { label: string; detail: string; on: string; off: string }> = {
  vatRegistered: {
    label: "VAT-registered",
    detail: "Receipts show VATable sales, 12% VAT and VAT-exempt sales; Senior/PWD items have VAT removed.",
    on: "From the next sale, sales are recorded and printed with the 12% VAT breakdown, and Senior/PWD items have VAT removed before their 20% discount. Prices stay the same: they already include VAT.",
    off: "From the next sale, receipts no longer show a VAT breakdown and Senior/PWD items keep their VAT before the 20% discount.",
  },
  allowNegativeStock: {
    label: "Allow stock below zero",
    detail: "Sales and adjustments may take stock below what's on hand.",
    on: "The Register can sell more than is on hand, and stock adjustments can go below zero. Stock counts will show negative numbers until it's restocked or counted.",
    off: "The Register will refuse to sell more than is on hand, and adjustments can't go below zero (an admin can still override one adjustment).",
  },
};

/**
 * How the store sells: two switches, in the database, changed only by admins
 * here. Each change is confirmed first and applies from the next sale; past
 * sales and their receipts keep what they were rung up with.
 *
 * Motion: while a change saves, a spinner sits by its switch; once saved, the
 * row flashes and "Last changed" cross-fades to the new line.
 */
export function StoreSetupSection({ settings }: { settings: StoreSettings }) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<{ key: Key; value: boolean } | null>(null);
  // The row just changed: flashed once (`n` restarts the flash for a second change to the same row).
  const [flash, setFlash] = useState<{ key: Key; n: number } | null>(null);

  const change = useMutation({
    mutationFn: (input: Partial<StoreSetup>) => settingsService.updateSetup(session!.accessToken, input),
    onSuccess: (setup) => {
      queryClient.setQueryData<StoreSettings>(["store-settings"], (old) => old && { ...old, ...setup });
      // Stock warnings and the Register's checks read the setup through the catalog too.
      void queryClient.invalidateQueries({ queryKey: catalogKey });
    },
  });

  function confirm() {
    if (!confirming) return;
    const { key, value } = confirming;
    change.mutate(
      { [key]: value },
      {
        onSuccess: () => {
          toast.success(`${SWITCHES[key].label}: ${value ? "on" : "off"}. It applies from the next sale.`);
          setConfirming(null);
          setFlash((f) => ({ key, n: (f?.n ?? 0) + 1 }));
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Couldn't change the setting. Please try again."),
      },
    );
  }

  const lastChanged = settings.setupUpdatedAt
    ? `Last changed${settings.setupUpdatedBy ? ` by ${settings.setupUpdatedBy.name}` : ""}, ${formatDateTime(settings.setupUpdatedAt)}`
    : "Never changed: both start off.";
  const pending = confirming && SWITCHES[confirming.key];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Store setup</CardTitle>
        <CardDescription>
          How the store sells. Changes apply from the next sale; past sales keep what they were rung up with.
          <span className="mt-1 grid text-xs">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={lastChanged}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: DURATION.base, ease: EASE }}
                className="col-start-1 row-start-1"
              >
                {lastChanged}
              </motion.span>
            </AnimatePresence>
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {(Object.keys(SWITCHES) as Key[]).map((key) => (
          <Field key={key} orientation="horizontal" className="relative py-4 first:pt-0 last:pb-0">
            {flash?.key === key && (
              <motion.span
                key={flash.n}
                aria-hidden
                className="pointer-events-none absolute -inset-x-2 inset-y-1 rounded-xl bg-primary/10"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.2, delay: 0.3 }}
              />
            )}
            <FieldContent>
              <FieldLabel htmlFor={`setup-${key}`}>{SWITCHES[key].label}</FieldLabel>
              <FieldDescription>{SWITCHES[key].detail}</FieldDescription>
            </FieldContent>
            {change.isPending && confirming?.key === key && <Spinner aria-label="Saving" />}
            <Switch
              id={`setup-${key}`}
              checked={settings[key]}
              disabled={change.isPending}
              // Not flipped yet: only once the change is confirmed and saved.
              onCheckedChange={(value) => setConfirming({ key, value: !!value })}
            />
          </Field>
        ))}
      </CardContent>

      <AlertDialog open={!!confirming} onOpenChange={(open) => !open && !change.isPending && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Turn {confirming?.value ? "on" : "off"} “{pending?.label}”?
            </AlertDialogTitle>
            <AlertDialogDescription>{confirming && (confirming.value ? pending?.on : pending?.off)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={change.isPending} onClick={confirm}>
              {change.isPending ? "Saving…" : `Turn ${confirming?.value ? "on" : "off"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
