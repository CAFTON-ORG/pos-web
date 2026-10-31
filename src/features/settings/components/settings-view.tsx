"use client";

import { useRef, useState } from "react";
import { ImageUp } from "lucide-react";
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
import type { StoreProfile, StoreProfileInput, StoreSettings } from "@/features/products/types";
import { usePhotoUpload } from "@/features/products/hooks/use-photo-upload";
import { PHOTO_TYPES, PhotoError } from "@/features/products/lib/image";
import { PhotoUploadError } from "@/features/products/services/product-photo.service";
import { prepareLogo } from "@/features/receipts/lib/logo";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DEFAULT_RECEIPT_FOOTER, Receipt } from "@/features/receipts/components/receipt";
import { PrinterSettingsDialog } from "@/features/receipts/components/printer-settings-dialog";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { settingsService } from "../services/settings.service";

const schema = z.object({
  name: z.string().trim().min(1, "The store needs a name.").max(100, "Keep it under 100 characters."),
  address: z.string().trim().max(300, "Keep it under 300 characters."),
  tin: z.string().trim().max(30, "Keep it under 30 characters."),
  phone: z.string().trim().max(40, "Keep it under 40 characters."),
  receiptHeader: z.string().trim().max(300, "Keep it under 300 characters."),
  receiptFooter: z.string().trim().max(300, "Keep it under 300 characters."),
});
type FormValues = z.infer<typeof schema>;

const blankToNull = (value: string) => value.trim() || null;
// The logo is made printer-ready before upload (prepareLogo), so the upload sends it as it is.
const asIs = async (file: File) => file;

/** Admin only: the store's details for receipts, and how the store is set up. */
export function SettingsView() {
  const { allowed } = useRequireRole("ADMIN");
  const { data: settings } = useStoreSettings();
  const [printerOpen, setPrinterOpen] = useState(false);
  const printer = useReceiptPrinter();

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
      <PrinterSettingsDialog
        open={printerOpen}
        onTestPrint={() => printer.print(sampleSale(settings.vatRegistered), { sample: true })}
        onOpenChange={setPrinterOpen}
      />
      {printer.printArea}
    </div>
  );
}

function StoreDetails({ settings }: { settings: StoreSettings }) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  // Starts at this device's roll; the other width is a tap away, since other registers may use it.
  const devicePaper = usePrinterPrefs().paperWidth;
  const [previewWidth, setPreviewWidth] = useState<58 | 80 | null>(null);
  const paperWidth = previewWidth ?? devicePaper;
  const save = useMutation({
    mutationFn: (input: StoreProfileInput) => settingsService.updateStore(session!.accessToken, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["store-settings"] }),
  });

  const store = settings.store;
  const logoInput = useRef<HTMLInputElement>(null);
  // The logo lives outside the form: it's uploaded on its own, and the form saves its File id.
  const [logo, setLogo] = useState({ fileId: store.logoFileId, url: store.logoUrl });
  const logoUpload = usePhotoUpload({ prepare: asIs, path: "/api/uploads/store-logo" });

  /** Shows the printer-ready logo at once and uploads it in the background. On failure the previous one comes back. */
  async function pickLogo(file: File | undefined) {
    if (!file) return;
    const previous = logo;
    try {
      const ready = await prepareLogo(file);
      setLogo({ fileId: previous.fileId, url: URL.createObjectURL(ready) });
      const fileId = await logoUpload.upload(new File([ready], "logo.png", { type: ready.type }));
      setLogo((current) => ({ ...current, fileId }));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLogo(previous);
      toast.error(
        error instanceof PhotoError || error instanceof PhotoUploadError || error instanceof ApiError
          ? error.message
          : "The logo couldn't be uploaded. Please try again.",
      );
    }
  }

  function removeLogo() {
    logoUpload.cancel();
    setLogo({ fileId: null, url: null });
  }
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
      receiptHeader: store.receiptHeader ?? "",
      receiptFooter: store.receiptFooter ?? "",
    },
  });
  const values = useWatch({ control });
  const preview: StoreProfile = {
    name: values.name?.trim() || store.name,
    address: blankToNull(values.address ?? ""),
    tin: blankToNull(values.tin ?? ""),
    phone: blankToNull(values.phone ?? ""),
    receiptHeader: blankToNull(values.receiptHeader ?? ""),
    receiptFooter: blankToNull(values.receiptFooter ?? ""),
    logoFileId: logo.fileId,
    logoUrl: logo.url,
  };
  const logoChanged = logo.fileId !== store.logoFileId;

  const onSubmit = handleSubmit((form) => {
    save.mutate(
      {
        name: form.name.trim(),
        address: blankToNull(form.address),
        tin: blankToNull(form.tin),
        phone: blankToNull(form.phone),
        receiptHeader: blankToNull(form.receiptHeader),
        receiptFooter: blankToNull(form.receiptFooter),
        logoFileId: logo.fileId,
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
            <Field>
              <FieldLabel htmlFor="store-logo">Logo</FieldLabel>
              <div className="flex flex-wrap items-center gap-3">
                {logo.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo.url} alt="" className="h-12 max-w-40 rounded border bg-white object-contain p-1" />
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={logoUpload.uploading}
                  onClick={() => logoInput.current?.click()}
                >
                  <ImageUp data-icon="inline-start" />
                  {logoUpload.uploading ? `Uploading… ${logoUpload.progress}%` : logo.url ? "Change" : "Add a logo"}
                </Button>
                {logo.url && (
                  <Button type="button" variant="ghost" size="sm" onClick={removeLogo}>
                    Remove
                  </Button>
                )}
                <input
                  ref={logoInput}
                  id="store-logo"
                  type="file"
                  accept={PHOTO_TYPES.join(",")}
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    void pickLogo(event.target.files?.[0]);
                    // Lets the same file be picked again after a failed upload.
                    event.target.value = "";
                  }}
                />
              </div>
              <FieldDescription>
                Printed above the store name in black and white, the way the receipt printer prints it.
              </FieldDescription>
            </Field>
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
            <Field data-invalid={!!errors.receiptHeader}>
              <FieldLabel htmlFor="store-header">Extra lines at the top</FieldLabel>
              <Textarea
                id="store-header"
                rows={2}
                placeholder={"Branch: Quiapo\nOpen 7am–9pm"}
                {...register("receiptHeader")}
              />
              <FieldDescription>Under the address and phone: a branch name, opening hours.</FieldDescription>
              <FieldError errors={[errors.receiptHeader]} />
            </Field>
            <Field data-invalid={!!errors.receiptFooter}>
              <FieldLabel htmlFor="store-footer">Message at the bottom</FieldLabel>
              <Textarea
                id="store-footer"
                rows={2}
                placeholder={DEFAULT_RECEIPT_FOOTER}
                {...register("receiptFooter")}
              />
              <FieldError errors={[errors.receiptFooter]} />
            </Field>
            <div>
              <Button type="submit" disabled={save.isPending || logoUpload.uploading || (!isDirty && !logoChanged)}>
                {save.isPending ? "Saving…" : "Save details"}
              </Button>
            </div>
          </FieldGroup>
        </form>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Preview</span>
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              value={[String(paperWidth)]}
              onValueChange={(value) => value[0] && setPreviewWidth(value[0] === "58" ? 58 : 80)}
              aria-label="Preview paper width"
            >
              <ToggleGroupItem value="58" className="px-2">
                58 mm
              </ToggleGroupItem>
              <ToggleGroupItem value="80" className="px-2">
                80 mm
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="flex justify-center rounded-lg bg-muted p-4">
            <Receipt
              sale={sampleSale(settings.vatRegistered)}
              store={preview}
              paperWidth={paperWidth}
              className="p-3 shadow-sm"
            />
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
