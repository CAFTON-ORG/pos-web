"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { formatDateTime } from "@/features/products/lib/format";
import type { StorePreferenceFields, StoreSettings } from "@/features/products/types";
import { ApiError } from "@/lib/api/client";
import { settingsService } from "../services/settings.service";

const NONE = "NONE";

type Form = {
  terms: string;
  receivingId: string;
  allowOverReceive: boolean;
  lowStock: string;
  slowDays: string;
  returnDisposition: StorePreferenceFields["defaultReturnDisposition"];
};

const toForm = (p: StoreSettings["preferences"]): Form => ({
  terms: p.defaultPaymentTermsDays === null ? "" : String(p.defaultPaymentTermsDays),
  receivingId: p.defaultReceivingLocationId ?? NONE,
  allowOverReceive: p.allowOverReceive,
  lowStock: p.defaultLowStockThreshold ?? "",
  slowDays: String(p.slowMoverDays),
  returnDisposition: p.defaultReturnDisposition,
});

/** What's wrong with each field, or nothing. Same limits as pos-api. */
function problems(f: Form) {
  const days = (value: string, min: number) => /^\d+$/.test(value) && +value >= min && +value <= 365;
  return {
    terms: f.terms.trim() && !days(f.terms.trim(), 0) ? "A whole number of days, 0 to 365." : null,
    lowStock: f.lowStock.trim() && !/^\d{1,9}(\.\d{1,3})?$/.test(f.lowStock.trim()) ? "A number, like 5 or 2.5." : null,
    slowDays: !days(f.slowDays.trim(), 1) ? "A whole number of days, 1 to 365." : null,
  };
}

const DISPOSITIONS = [
  { value: "RESTOCK", label: "Restock" },
  { value: "ASK", label: "Ask every time" },
] as const;

/**
 * Admin only, Settings → Purchasing & inventory: the defaults purchasing and inventory start
 * from. Saving changes only what's made from then on: orders, deliveries,
 * invoices, items and returns already made keep what they have. Saved as one
 * form with its own stale-copy check, so another admin's save isn't lost.
 * Its Discard / Save go in the Settings modal's footer (`footer`) while it's on
 * screen (`active`); whether it has unsaved changes is reported (`onDirty`).
 */
export function StorePreferencesSection({
  settings,
  active,
  footer,
  onDirty,
}: {
  settings: StoreSettings;
  active: boolean;
  footer: HTMLElement | null;
  onDirty: (dirty: boolean) => void;
}) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { data: locations = [] } = useMyLocations();
  const saved = settings.preferences;
  const [form, setForm] = useState<Form>(() => toForm(saved));
  // The copy the form was started from: a save from an older one is refused.
  const [base, setBase] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const issues = problems(form);
  const invalid = Object.values(issues).some(Boolean);
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(base));
  useEffect(() => onDirty(dirty), [onDirty, dirty]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: () =>
      settingsService.updatePreferences(session!.accessToken, {
        defaultPaymentTermsDays: form.terms.trim() === "" ? null : Number(form.terms),
        defaultReceivingLocationId: form.receivingId === NONE ? null : form.receivingId,
        allowOverReceive: form.allowOverReceive,
        defaultLowStockThreshold: form.lowStock.trim() || null,
        slowMoverDays: Number(form.slowDays),
        defaultReturnDisposition: form.returnDisposition,
        expectedUpdatedAt: base.updatedAt,
      }),
    onSuccess: (preferences) => {
      queryClient.setQueryData<StoreSettings>(["store-settings"], (old) => old && { ...old, preferences });
      setBase(preferences);
      setForm(toForm(preferences));
      setSubmitted(false);
      toast.success("Saved. New orders, deliveries, items and returns start from these.");
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        // Someone else saved meanwhile: show theirs, and keep nothing of ours that would silently overwrite it.
        await queryClient.refetchQueries({ queryKey: ["store-settings"] });
        const fresh = queryClient.getQueryData<StoreSettings>(["store-settings"]);
        if (!fresh) return;
        setBase(fresh.preferences);
        setForm(toForm(fresh.preferences));
        toast.error(
          `${fresh.preferences.updatedBy?.name ?? "Someone"} changed these just now. Their settings are shown: make your change again.`,
        );
      } else toast.error(error instanceof ApiError ? error.message : "Couldn't save. Please try again.");
    },
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalid || !dirty) return;
    save.mutate();
  }

  const receivingItems = [
    { value: NONE, label: "Wherever the person is working" },
    ...locations.map((l) => ({ value: l.id, label: l.name })),
    // Saved but archived since: still shown, so it's clear why it isn't used.
    ...(base.defaultReceivingLocation && !locations.some((l) => l.id === base.defaultReceivingLocation!.id)
      ? [{ value: base.defaultReceivingLocation.id, label: `${base.defaultReceivingLocation.name} (archived)` }]
      : []),
  ];
  const lastChanged = base.updatedAt
    ? `Last changed${base.updatedBy ? ` by ${base.updatedBy.name}` : ""}, ${formatDateTime(base.updatedAt)}`
    : "Never changed: these are the starting defaults.";

  return (
    <form id="store-preferences-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        Changing these never changes orders, invoices, items or returns already made.
        <span className="mt-1 block text-xs">{lastChanged}</span>
      </p>
      <div>
        <FieldGroup>
          <Field data-invalid={(submitted && !!issues.terms) || undefined}>
            <FieldLabel htmlFor="pref-terms">Default payment terms</FieldLabel>
            <InputGroup className="max-w-48">
              <InputGroupInput
                id="pref-terms"
                inputMode="numeric"
                placeholder="0"
                value={form.terms}
                onChange={(e) => set("terms", e.target.value)}
                aria-invalid={(submitted && !!issues.terms) || undefined}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>days</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              When an invoice from a supplier without their own terms is due. Blank: on the invoice date.
            </FieldDescription>
            {submitted && issues.terms && <FieldError>{issues.terms}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="pref-receiving">Default receiving location</FieldLabel>
            <Select items={receivingItems} value={form.receivingId} onValueChange={(v) => v && set("receivingId", v)}>
              <SelectTrigger id="pref-receiving" className="w-full max-w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {receivingItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              Where purchase orders and deliveries go unless another location is picked. People who don&apos;t work
              there keep their own.
            </FieldDescription>
          </Field>

          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="pref-over">Allow over-receiving</FieldLabel>
              <FieldDescription>
                Anyone confirming a delivery may accept more than the purchase order asked for. Off: only an admin can,
                one delivery at a time.
              </FieldDescription>
            </FieldContent>
            <Switch
              id="pref-over"
              checked={form.allowOverReceive}
              onCheckedChange={(v) => set("allowOverReceive", !!v)}
            />
          </Field>

          <Field data-invalid={(submitted && !!issues.lowStock) || undefined}>
            <FieldLabel htmlFor="pref-low">Default low-stock alert</FieldLabel>
            <Input
              id="pref-low"
              inputMode="decimal"
              placeholder="None"
              className="max-w-48"
              value={form.lowStock}
              onChange={(e) => set("lowStock", e.target.value)}
              aria-invalid={(submitted && !!issues.lowStock) || undefined}
            />
            <FieldDescription>
              What new items start with on the product form, in their own unit. Blank: no alert until one is set.
            </FieldDescription>
            {submitted && issues.lowStock && <FieldError>{issues.lowStock}</FieldError>}
          </Field>

          <Field data-invalid={(submitted && !!issues.slowDays) || undefined}>
            <FieldLabel htmlFor="pref-slow">Slow-mover window</FieldLabel>
            <InputGroup className="max-w-48">
              <InputGroupInput
                id="pref-slow"
                inputMode="numeric"
                value={form.slowDays}
                onChange={(e) => set("slowDays", e.target.value)}
                aria-invalid={(submitted && !!issues.slowDays) || undefined}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>days</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              How far back Inventory Reports look for slow movers, unless another period is picked.
            </FieldDescription>
            {submitted && issues.slowDays && <FieldError>{issues.slowDays}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="pref-return">Returned items start on</FieldLabel>
            <Select
              items={DISPOSITIONS}
              value={form.returnDisposition}
              onValueChange={(v) => v && set("returnDisposition", v as Form["returnDisposition"])}
            >
              <SelectTrigger id="pref-return" className="w-full max-w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {DISPOSITIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              On a sales return, each item starts on Restock (back on the shelf), or with nothing picked so whoever does
              the return decides each time.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </div>
      {active &&
        footer &&
        createPortal(
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground" role="status">
              {dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || save.isPending}
                onClick={() => {
                  setForm(toForm(base));
                  setSubmitted(false);
                }}
              >
                Discard
              </Button>
              <Button type="submit" form="store-preferences-form" disabled={!dirty || save.isPending}>
                {save.isPending && <Spinner data-icon="inline-start" />}
                {save.isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>,
          footer,
        )}
    </form>
  );
}
