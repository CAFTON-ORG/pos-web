"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { ImageUp, Receipt as ReceiptIcon, ScrollText, Settings2, Store } from "lucide-react";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ApiError } from "@/lib/api/client";
import { useLeaveGuard } from "@/lib/leave-guard";
import { useSession } from "@/features/auth/hooks/use-session";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { usePhotoUpload } from "@/features/products/hooks/use-photo-upload";
import { formatDateTime } from "@/features/products/lib/format";
import { PHOTO_TYPES, PhotoError } from "@/features/products/lib/image";
import { PhotoUploadError } from "@/features/products/services/product-photo.service";
import type { StoreProfile, StoreProfileInput, StoreSettings } from "@/features/products/types";
import { DEFAULT_RECEIPT_FOOTER, Receipt } from "@/features/receipts/components/receipt";
import { prepareLogo } from "@/features/receipts/lib/logo";
import { usePrinterPrefs } from "@/features/receipts/lib/printer-prefs";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { settingsService } from "../services/settings.service";
import { StoreSetupSection } from "./store-setup-section";

const schema = z.object({
  name: z.string().trim().min(1, "The store needs a name.").max(100, "Keep it under 100 characters."),
  address: z.string().trim().max(300, "Keep it under 300 characters."),
  tin: z.string().trim().max(30, "Keep it under 30 characters."),
  phone: z.string().trim().max(40, "Keep it under 40 characters."),
  receiptHeader: z.string().trim().max(300, "Keep it under 300 characters."),
  receiptFooter: z.string().trim().max(300, "Keep it under 300 characters."),
  invoiceTitle: z.string().trim().max(40, "Keep it under 40 characters."),
  machineId: z.string().trim().max(40, "Keep it under 40 characters."),
  serialNo: z.string().trim().max(40, "Keep it under 40 characters."),
  ptuNo: z.string().trim().max(60, "Keep it under 60 characters."),
  ptuDateIssued: z.string().trim().max(40, "Keep it under 40 characters."),
  providerDetails: z.string().trim().max(500, "Keep it under 500 characters."),
  invoiceNotice: z.string().trim().max(300, "Keep it under 300 characters."),
  showZeroRated: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
type TextKey = Exclude<keyof FormValues, "showZeroRated">;

/**
 * The BIR registration details, as text the store copies from its registration
 * (the app doesn't decide what's required: the store's accountant does). Where
 * each prints follows the rules for POS invoices: the machine at the top, the
 * permit and the provider at the bottom.
 */
const BIR_FIELDS = [
  {
    key: "invoiceTitle",
    label: "Document title",
    placeholder: "SALES INVOICE",
    description: "Printed above the number, which then reads “No.” instead of “Receipt #”.",
  },
  { key: "machineId", label: "MIN (machine identification no.)", placeholder: "", description: "At the top." },
  { key: "serialNo", label: "Machine serial no.", placeholder: "", description: "At the top." },
  { key: "ptuNo", label: "Permit to Use (PTU) no.", placeholder: "", description: "At the bottom." },
  { key: "ptuDateIssued", label: "PTU date issued", placeholder: "MM/DD/YYYY", description: "At the bottom." },
  {
    key: "providerDetails",
    label: "POS provider",
    placeholder: "Name\nAddress\nTIN\nAccreditation no., date issued, valid until",
    description: "At the bottom, line by line as typed.",
    multiline: true,
  },
  {
    key: "invoiceNotice",
    label: "Statement",
    placeholder: "Wording your registration requires, e.g. on non-VAT invoices",
    description: "At the bottom, in bold.",
    multiline: true,
  },
] as const;

export const SETTINGS_TABS = ["store", "receipt", "bir", "setup"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
type Section = Exclude<SettingsTab, "setup">;

/** Which fields each tab saves: one tab's Save never sends another's edits. */
const SECTION_FIELDS: Record<Section, (keyof FormValues)[]> = {
  store: ["name", "address", "tin", "phone"],
  receipt: ["receiptHeader", "receiptFooter"],
  bir: [...BIR_FIELDS.map((f) => f.key), "showZeroRated"],
};

const blankToNull = (value: string) => value.trim() || null;
// The logo is made printer-ready before upload (prepareLogo), so the upload sends it as it is.
const asIs = async (file: File) => file;

const toForm = (store: StoreProfile): FormValues => ({
  name: store.name,
  address: store.address ?? "",
  tin: store.tin ?? "",
  phone: store.phone ?? "",
  receiptHeader: store.receiptHeader ?? "",
  receiptFooter: store.receiptFooter ?? "",
  invoiceTitle: store.invoiceTitle ?? "",
  machineId: store.machineId ?? "",
  serialNo: store.serialNo ?? "",
  ptuNo: store.ptuNo ?? "",
  ptuDateIssued: store.ptuDateIssued ?? "",
  providerDetails: store.providerDetails ?? "",
  invoiceNotice: store.invoiceNotice ?? "",
  showZeroRated: store.showZeroRated,
});

/**
 * Settings' tabs. Store, Receipt and BIR registration are one form, so edits
 * survive switching tabs, but each tab saves only its own fields, against the
 * copy it was loaded from (a save from an outdated copy is refused). Store
 * setup saves on its own, switch by switch.
 */
export function StoreDetailsTabs({
  settings,
  tab,
  onTabChange,
}: {
  settings: StoreSettings;
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
}) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { refetch } = useStoreSettings();
  // The details as last loaded or saved: what Discard goes back to, and what a save says it's based on.
  const [saved, setSaved] = useState(settings.store);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(settings.store) });
  const {
    register,
    control,
    trigger,
    getValues,
    reset,
    resetField,
    formState: { errors, dirtyFields },
  } = form;

  // The logo lives outside the form: it's uploaded on its own, and the Store tab saves its File id.
  const logoInput = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useState({ fileId: settings.store.logoFileId, url: settings.store.logoUrl });
  const logoUpload = usePhotoUpload({ prepare: asIs, path: "/api/uploads/store-logo" });
  const logoChanged = logo.fileId !== saved.logoFileId;

  const changes = (section: Section) =>
    SECTION_FIELDS[section].filter((key) => dirtyFields[key]).length + (section === "store" && logoChanged ? 1 : 0);
  const anyChanges = (Object.keys(SECTION_FIELDS) as Section[]).some((section) => changes(section) > 0);
  useLeaveGuard(anyChanges);

  const save = useMutation({
    mutationFn: (input: StoreProfileInput) => settingsService.updateStore(session!.accessToken, input),
  });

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

  /** The store as it was just saved (or reloaded): the form's new baseline for these fields. */
  function settle(store: StoreProfile, fields: (keyof FormValues)[]) {
    setSaved(store);
    queryClient.setQueryData<StoreSettings>(["store-settings"], (old) => old && { ...old, store });
    const fresh = toForm(store);
    for (const key of fields) resetField(key, { defaultValue: fresh[key] });
  }

  async function saveSection(section: Section) {
    const fields = SECTION_FIELDS[section];
    if (!(await trigger(fields))) return;
    const values = getValues();
    const input: StoreProfileInput = { expectedUpdatedAt: saved.updatedAt };
    for (const key of fields) {
      const value = values[key];
      Object.assign(input, { [key]: typeof value === "string" ? (key === "name" ? value.trim() : blankToNull(value)) : value });
    }
    if (section === "store" && logoChanged) input.logoFileId = logo.fileId;

    save.mutate(input, {
      onSuccess: (store) => {
        settle(store, fields);
        if (section === "store") setLogo({ fileId: store.logoFileId, url: store.logoUrl });
        toast.success("Saved. New receipts will show it.");
      },
      onError: (error) => {
        if (error instanceof ApiError && error.status === 409) {
          toast.error(error.message, { action: { label: "Reload", onClick: () => void reload() }, duration: 15_000 });
        } else {
          toast.error(error instanceof ApiError ? error.message : "Couldn't save. Please try again.");
        }
      },
    });
  }

  /** Throws away every edit and loads what's saved now (after someone else's save). */
  async function reload() {
    const { data } = await refetch();
    if (!data) return;
    setSaved(data.store);
    reset(toForm(data.store));
    logoUpload.cancel();
    setLogo({ fileId: data.store.logoFileId, url: data.store.logoUrl });
  }

  function discard(section: Section) {
    for (const key of SECTION_FIELDS[section]) resetField(key);
    if (section === "store") {
      logoUpload.cancel();
      setLogo({ fileId: saved.logoFileId, url: saved.logoUrl });
    }
  }

  const lastChanged = saved.updatedAt
    ? `Last changed${saved.updatedBy ? ` by ${saved.updatedBy.name}` : ""}, ${formatDateTime(saved.updatedAt)}`
    : "Not saved yet: receipts show the defaults.";

  /** A tab of the details form: its fields, the receipt preview beside them, and its own save bar. */
  const section = (name: Section, title: string, description: string, fields: ReactNode) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {description}
            <span className="mt-1 block text-xs">{lastChanged}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void saveSection(name);
            }}
          >
            <FieldGroup>{fields}</FieldGroup>
            <SaveBar
              changes={changes(name)}
              saving={save.isPending || logoUpload.uploading}
              onDiscard={() => discard(name)}
            />
          </form>
        </CardContent>
      </Card>
      <ReceiptPreview control={control} store={saved} logo={logo} vatRegistered={settings.vatRegistered} />
    </div>
  );

  const textField = (key: TextKey, label: string, props: { placeholder?: string; description?: string; rows?: number }) => (
    <Field data-invalid={!!errors[key]}>
      <FieldLabel htmlFor={`store-${key}`}>{label}</FieldLabel>
      {props.rows ? (
        <Textarea id={`store-${key}`} rows={props.rows} placeholder={props.placeholder} {...register(key)} />
      ) : (
        <Input id={`store-${key}`} placeholder={props.placeholder} aria-invalid={!!errors[key]} {...register(key)} />
      )}
      {props.description && <FieldDescription>{props.description}</FieldDescription>}
      <FieldError errors={[errors[key]]} />
    </Field>
  );

  const tabTrigger = (value: SettingsTab, icon: ReactNode, label: string) => {
    const unsaved = value !== "setup" && changes(value) > 0;
    return (
      <TabsTrigger value={value} className="px-3">
        {icon}
        {label}
        {unsaved && <span className="size-1.5 rounded-full bg-primary" aria-label="Unsaved changes" />}
      </TabsTrigger>
    );
  };

  return (
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as SettingsTab)}>
      {/* Edits are kept when switching tabs; the dot marks a tab with unsaved ones. */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <TabsList>
          {tabTrigger("store", <Store />, "Store")}
          {tabTrigger("receipt", <ReceiptIcon />, "Receipt")}
          {tabTrigger("bir", <ScrollText />, "BIR registration")}
          {tabTrigger("setup", <Settings2 />, "Store setup")}
        </TabsList>
      </div>

      <TabsContent value="store" className="pt-2">
        {section(
          "store",
          "Store",
          "Who the store is, at the top of every receipt.",
          <>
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
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      logoUpload.cancel();
                      setLogo({ fileId: null, url: null });
                    }}
                  >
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
            {textField("name", "Store name", {})}
            {textField("address", "Address", { rows: 2 })}
            <div className="grid gap-4 sm:grid-cols-2">
              {textField("tin", "TIN", {
                placeholder: "123-456-789-00000",
                description: `Shown as ${settings.vatRegistered ? "VAT Reg TIN" : "Non-VAT Reg TIN"}.`,
              })}
              {textField("phone", "Phone", {})}
            </div>
          </>,
        )}
      </TabsContent>

      <TabsContent value="receipt" className="pt-2">
        {section(
          "receipt",
          "Receipt",
          "Extra lines under the store's details, and the message at the bottom.",
          <>
            {textField("receiptHeader", "Extra lines at the top", {
              rows: 2,
              placeholder: "Branch: Quiapo\nOpen 7am–9pm",
              description: "Under the address and phone: a branch name, opening hours.",
            })}
            {textField("receiptFooter", "Message at the bottom", { rows: 2, placeholder: DEFAULT_RECEIPT_FOOTER })}
          </>,
        )}
      </TabsContent>

      <TabsContent value="bir" className="pt-2">
        {section(
          "bir",
          "BIR registration",
          "Copy these from the store's BIR registration, as your accountant says the invoice must show them. Blank ones aren't printed.",
          <>
            {BIR_FIELDS.map((field) => (
              <Fragment key={field.key}>
                {textField(field.key, field.label, {
                  placeholder: field.placeholder,
                  description: field.description,
                  rows: "multiline" in field ? 3 : undefined,
                })}
              </Fragment>
            ))}
            {settings.vatRegistered && (
              <Controller
                control={control}
                name="showZeroRated"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="store-zero-rated">Show “Zero-Rated Sales”</FieldLabel>
                      <FieldDescription>
                        The store has none, so it always prints 0.00. Keep it if your registration lists it.
                      </FieldDescription>
                    </FieldContent>
                    <Switch id="store-zero-rated" checked={field.value} onCheckedChange={(on) => field.onChange(!!on)} />
                  </Field>
                )}
              />
            )}
          </>,
        )}
      </TabsContent>

      <TabsContent value="setup" className="pt-2">
        <StoreSetupSection settings={settings} />
      </TabsContent>
    </Tabs>
  );
}

/** Appears once the tab has changes: how many, Discard and Save. Sticks to the bottom while scrolling. */
function SaveBar({ changes, saving, onDiscard }: { changes: number; saving: boolean; onDiscard: () => void }) {
  if (changes === 0) return null;
  return (
    // Edge to edge of the card (its padding is --card-spacing), so it reads as the card's footer.
    <div className="sticky bottom-0 z-10 -mx-(--card-spacing) mt-6 flex flex-wrap items-center justify-between gap-3 border-t bg-card/95 px-(--card-spacing) py-3 backdrop-blur">
      <span className="text-sm text-muted-foreground" role="status">
        {changes === 1 ? "1 unsaved change" : `${changes} unsaved changes`}
      </span>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" disabled={saving} onClick={onDiscard}>
          Discard
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}

/** The receipt as the edits so far would print it, on this device's roll or the other. */
function ReceiptPreview({
  control,
  store,
  logo,
  vatRegistered,
}: {
  control: Control<FormValues>;
  store: StoreProfile;
  logo: { fileId: string | null; url: string | null };
  vatRegistered: boolean;
}) {
  const values = useWatch({ control });
  // Starts at this device's roll; the other width is a tap away, since other registers may use it.
  const devicePaper = usePrinterPrefs().paperWidth;
  const [previewWidth, setPreviewWidth] = useState<58 | 80 | null>(null);
  const paperWidth = previewWidth ?? devicePaper;
  const text = (value: string | undefined) => blankToNull(value ?? "");
  const preview: StoreProfile = {
    ...store,
    name: values.name?.trim() || store.name,
    address: text(values.address),
    tin: text(values.tin),
    phone: text(values.phone),
    receiptHeader: text(values.receiptHeader),
    receiptFooter: text(values.receiptFooter),
    invoiceTitle: text(values.invoiceTitle),
    machineId: text(values.machineId),
    serialNo: text(values.serialNo),
    ptuNo: text(values.ptuNo),
    ptuDateIssued: text(values.ptuDateIssued),
    providerDetails: text(values.providerDetails),
    invoiceNotice: text(values.invoiceNotice),
    showZeroRated: values.showZeroRated ?? store.showZeroRated,
    logoFileId: logo.fileId,
    logoUrl: logo.url,
  };

  return (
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
        <Receipt sale={sampleSale(vatRegistered)} store={preview} paperWidth={paperWidth} className="p-3 shadow-sm" />
      </div>
    </div>
  );
}
