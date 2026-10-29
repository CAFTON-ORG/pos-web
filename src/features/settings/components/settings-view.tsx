"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { PageHeader } from "@/components/shared/page-header";
import { ApiError } from "@/lib/api/client";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { useSession } from "@/features/auth/hooks/use-session";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import type { StoreProfile, StoreSettings } from "@/features/products/types";
import { Receipt } from "@/features/receipts/components/receipt";
import { PrinterSettingsDialog } from "@/features/receipts/components/printer-settings-dialog";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import type { Sale } from "@/features/register/types";
import { settingsService } from "../services/settings.service";

const schema = z.object({
  name: z.string().trim().min(1, "The store needs a name.").max(100, "Keep it under 100 characters."),
  address: z.string().trim().max(300, "Keep it under 300 characters."),
  tin: z.string().trim().max(30, "Keep it under 30 characters."),
  phone: z.string().trim().max(40, "Keep it under 40 characters."),
  receiptFooter: z.string().trim().max(300, "Keep it under 300 characters."),
});
type FormValues = z.infer<typeof schema>;

const blankToNull = (value: string) => value.trim() || null;

/** Admin only: the store's details for receipts, and how the store is set up. */
export function SettingsView() {
  const { allowed } = useRequireRole("ADMIN");
  const { data: settings } = useStoreSettings();
  const [printerOpen, setPrinterOpen] = useState(false);

  if (!allowed || !settings) return null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        description="How the store appears on receipts, and how it's set up."
        action={
          <Button variant="outline" onClick={() => setPrinterOpen(true)}>
            This device&apos;s printer
          </Button>
        }
      />
      {/* Keyed so the form reseeds once the saved details come back. */}
      <StoreDetails key={JSON.stringify(settings.store)} settings={settings} />
      <StoreSetup settings={settings} />
      <PrinterSettingsDialog open={printerOpen} onOpenChange={setPrinterOpen} />
    </div>
  );
}

function StoreDetails({ settings }: { settings: StoreSettings }) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { paperWidth } = usePrinterPrefs();
  const save = useMutation({
    mutationFn: (input: StoreProfile) => settingsService.updateStore(session!.accessToken, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["store-settings"] }),
  });

  const store = settings.store;
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: store.name,
      address: store.address ?? "",
      tin: store.tin ?? "",
      phone: store.phone ?? "",
      receiptFooter: store.receiptFooter ?? "",
    },
  });
  const values = useWatch({ control });
  const preview: StoreProfile = {
    name: values.name?.trim() || store.name,
    address: blankToNull(values.address ?? ""),
    tin: blankToNull(values.tin ?? ""),
    phone: blankToNull(values.phone ?? ""),
    receiptFooter: blankToNull(values.receiptFooter ?? ""),
  };

  const onSubmit = handleSubmit((form) => {
    save.mutate(
      {
        name: form.name.trim(),
        address: blankToNull(form.address),
        tin: blankToNull(form.tin),
        phone: blankToNull(form.phone),
        receiptFooter: blankToNull(form.receiptFooter),
      },
      {
        onSuccess: () => toast.success("Saved. New receipts will show these details."),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the store details."),
      },
    );
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Store details</CardTitle>
        <CardDescription>Printed at the top and bottom of every receipt.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="store-name">Store name</FieldLabel>
              <Input id="store-name" {...register("name")} aria-invalid={!!errors.name} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.address}>
              <FieldLabel htmlFor="store-address">Address</FieldLabel>
              <Textarea id="store-address" rows={2} {...register("address")} />
              <FieldError errors={[errors.address]} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.tin}>
                <FieldLabel htmlFor="store-tin">TIN</FieldLabel>
                <Input id="store-tin" placeholder="123-456-789-00000" {...register("tin")} />
                <FieldDescription>
                  Shown as {settings.vatRegistered ? "VAT Reg TIN" : "Non-VAT Reg TIN"}.
                </FieldDescription>
                <FieldError errors={[errors.tin]} />
              </Field>
              <Field data-invalid={!!errors.phone}>
                <FieldLabel htmlFor="store-phone">Phone</FieldLabel>
                <Input id="store-phone" {...register("phone")} />
                <FieldError errors={[errors.phone]} />
              </Field>
            </div>
            <Field data-invalid={!!errors.receiptFooter}>
              <FieldLabel htmlFor="store-footer">Message at the bottom</FieldLabel>
              <Textarea
                id="store-footer"
                rows={2}
                placeholder="Thank you! Come again."
                {...register("receiptFooter")}
              />
              <FieldError errors={[errors.receiptFooter]} />
            </Field>
            <div>
              <Button type="submit" disabled={save.isPending || !isDirty}>
                {save.isPending ? "Saving…" : "Save details"}
              </Button>
            </div>
          </FieldGroup>
        </form>

        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Preview · {paperWidth} mm</span>
          <div className="rounded-lg bg-muted p-4">
            <Receipt sale={sampleSale(settings.vatRegistered)} store={preview} paperWidth={paperWidth} className="p-3 shadow-sm" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** The switches that come from the server's environment, shown so admins know where they are. */
function StoreSetup({ settings }: { settings: StoreSettings }) {
  const rows = [
    {
      label: "VAT-registered",
      on: settings.vatRegistered,
      detail: "Receipts show VATable sales, 12% VAT and VAT-exempt sales; Senior/PWD items have VAT removed.",
      env: "VAT_REGISTERED",
    },
    {
      label: "Allow stock below zero",
      on: settings.allowNegativeStock,
      detail: "Sales and adjustments may take stock below what's on hand.",
      env: "ALLOW_NEGATIVE_STOCK",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Store setup</CardTitle>
        <CardDescription>Set on the server. Change them in pos-api&apos;s .env and restart it.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {rows.map((row) => (
          <div key={row.env} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <div>
              <div className="text-sm font-medium">{row.label}</div>
              <div className="text-sm text-muted-foreground">{row.detail}</div>
              <code className="text-xs text-muted-foreground">{row.env}</code>
            </div>
            <span className={row.on ? "text-sm font-medium text-primary" : "text-sm text-muted-foreground"}>
              {row.on ? "On" : "Off"}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Made-up sale for the receipt preview. */
function sampleSale(vatRegistered: boolean): Sale {
  return {
    id: "sample",
    receiptNo: 123,
    status: "COMPLETED",
    cashier: { id: "sample", name: "Cashier" },
    createdAt: new Date().toISOString(),
    subtotal: 22400,
    lessVat: 0,
    discountTotal: 0,
    orderDiscount: 0,
    orderDiscountReason: null,
    total: 22400,
    vatRegistered,
    vatableSales: vatRegistered ? 20000 : 0,
    vatAmount: vatRegistered ? 2400 : 0,
    vatExemptSales: 0,
    specialDiscount: null,
    amountPaid: 25000,
    change: 2600,
    items: [
      {
        id: "a",
        variantId: "a",
        productName: "Iced Coffee",
        variantName: "16 oz",
        sku: null,
        unitSymbol: "pc",
        quantity: "2",
        unitPrice: 11200,
        lineDiscount: 0,
        specialDiscount: 0,
        orderDiscount: 0,
        lineTotal: 22400,
        vatExempt: false,
        refundedQuantity: "0",
        refundedAmount: 0,
      },
    ],
    payments: [{ method: "CASH", amount: 25000, reference: null }],
    refunds: [],
    voided: null,
  };
}
