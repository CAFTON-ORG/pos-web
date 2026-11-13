"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import {
  Check,
  ChevronDown,
  Eye,
  MonitorSmartphone,
  Receipt as ReceiptIcon,
  ScrollText,
  Settings2,
  Store,
} from "lucide-react";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { TabsList } from "@/components/ui/tabs";
import { MotionTabs, MotionTabsContent, MotionTabsTrigger } from "@/components/shared/motion/motion-tabs";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ApiError } from "@/lib/api/client";
import { useLeaveGuard } from "@/lib/leave-guard";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSession } from "@/features/auth/hooks/use-session";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { usePhotoUpload } from "@/features/products/hooks/use-photo-upload";
import { formatDateTime } from "@/features/products/lib/format";
import { PhotoError } from "@/features/products/lib/image";
import { PhotoUploadError } from "@/features/products/services/product-photo.service";
import type { StoreProfile, StoreProfileInput, StoreSettings } from "@/features/products/types";
import { DEFAULT_RECEIPT_FOOTER, type ReceiptPart } from "@/features/receipts/components/receipt";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { prepareLogo } from "@/features/receipts/lib/logo";
import { settingsService } from "../services/settings.service";
import { LogoField } from "./logo-field";
import { ReceiptPreview } from "./receipt-preview";
import { StorePreferencesSection } from "./store-preferences-section";
import { StoreSetupSection } from "./store-setup-section";

/** Longest each detail may be (pos-api's limits), shown as a counter on the multi-line ones. */
const LIMITS = {
  name: 100,
  address: 300,
  tin: 30,
  phone: 40,
  receiptHeader: 300,
  receiptFooter: 300,
  invoiceTitle: 40,
  machineId: 40,
  serialNo: 40,
  ptuNo: 60,
  ptuDateIssued: 40,
  providerDetails: 500,
  invoiceNotice: 300,
} as const;
type TextKey = keyof typeof LIMITS;

const text = (key: TextKey) => z.string().trim().max(LIMITS[key], `Keep it under ${LIMITS[key]} characters.`);
const schema = z.object({
  name: text("name").min(1, "The store needs a name."),
  address: text("address"),
  tin: text("tin"),
  phone: text("phone"),
  receiptHeader: text("receiptHeader"),
  receiptFooter: text("receiptFooter"),
  invoiceTitle: text("invoiceTitle"),
  machineId: text("machineId"),
  serialNo: text("serialNo"),
  ptuNo: text("ptuNo"),
  ptuDateIssued: text("ptuDateIssued"),
  providerDetails: text("providerDetails"),
  invoiceNotice: text("invoiceNotice"),
  showZeroRated: z.boolean(),
});
export type StoreFormValues = z.infer<typeof schema>;
type FormKey = keyof StoreFormValues;

/**
 * The BIR registration details, as text the store copies from its registration
 * (the app doesn't decide what's required: the store's accountant does). Where
 * each prints follows the rules for POS invoices: the machine at the top, the
 * permit and the provider at the bottom. `help` says where to find each one.
 */
const BIR_FIELDS = [
  {
    key: "invoiceTitle",
    label: "Document title",
    placeholder: "SALES INVOICE",
    description: "Printed above the number, which then reads “No.” instead of “Receipt #”.",
    help: "POS sales are now issued a Sales Invoice; use the title your registration gives.",
  },
  {
    key: "machineId",
    label: "MIN (machine identification no.)",
    placeholder: "",
    description: "At the top.",
    help: "On this machine's Permit to Use (PTU).",
  },
  {
    key: "serialNo",
    label: "Machine serial no.",
    placeholder: "",
    description: "At the top.",
    help: "The serial number registered for this machine, as on its PTU.",
  },
  {
    key: "ptuNo",
    label: "Permit to Use (PTU) no.",
    placeholder: "",
    description: "At the bottom.",
    help: "The permit's own number, on the PTU the BIR issued for this machine.",
  },
  {
    key: "ptuDateIssued",
    label: "PTU date issued",
    placeholder: "MM/DD/YYYY",
    description: "At the bottom.",
    help: "The issue date on the same permit, written as it is there.",
  },
  {
    key: "providerDetails",
    label: "POS provider",
    placeholder: "Name\nAddress\nTIN\nAccreditation no., date issued, valid until",
    description: "At the bottom, line by line as typed.",
    help: "Whoever supplies this POS software: from their BIR accreditation certificate.",
    multiline: true,
  },
  {
    key: "invoiceNotice",
    label: "Statement",
    placeholder: "Wording your registration requires, e.g. on non-VAT invoices",
    description: "At the bottom, in bold.",
    help: "Exactly as your registration or accountant words it.",
    multiline: true,
  },
] as const;

/** What a store still has to confirm with its accountant (pos-web#27): none of it is decided by the app. */
const ACCOUNTANT_CHECKLIST = [
  "What goes in each field here, and whether “Zero-Rated Sales” must stay on VAT receipts.",
  "Whether invoices must show the buyer's name, address and TIN (e.g. for sales to businesses). The Register doesn't ask for them yet.",
  "Whether receipt numbers need a fixed format or a set range for this machine.",
  "Any wording for reprints, voids and refunds.",
];

/** Field names as a person reads them: for saying what someone else changed. */
const FIELD_LABELS: Record<FormKey, string> = {
  name: "store name",
  address: "address",
  tin: "TIN",
  phone: "phone",
  receiptHeader: "extra lines at the top",
  receiptFooter: "message at the bottom",
  invoiceTitle: "document title",
  machineId: "MIN",
  serialNo: "serial no.",
  ptuNo: "PTU no.",
  ptuDateIssued: "PTU date issued",
  providerDetails: "POS provider",
  invoiceNotice: "statement",
  showZeroRated: "Zero-Rated Sales line",
};

export const SETTINGS_TABS = ["store", "receipt", "bir", "setup", "device"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
type Section = Exclude<SettingsTab, "setup" | "device">;
const SECTIONS: Section[] = ["store", "receipt", "bir"];
const isSection = (tab: SettingsTab): tab is Section => (SECTIONS as string[]).includes(tab);

/** Which fields each tab saves: one tab's Save never sends another's edits. */
const SECTION_FIELDS: Record<Section, FormKey[]> = {
  store: ["name", "address", "tin", "phone"],
  receipt: ["receiptHeader", "receiptFooter"],
  bir: [...BIR_FIELDS.map((f) => f.key), "showZeroRated"],
};
const ALL_FIELDS = Object.keys(schema.shape) as FormKey[];

const blankToNull = (value: string) => value.trim() || null;
// The logo is made printer-ready before upload (prepareLogo), so the upload sends it as it is.
const asIs = async (file: File) => file;
// How long the preview keeps pointing at a part after the last focus or keystroke in its field.
const HIGHLIGHT_MS = 2500;

const toForm = (store: StoreProfile): StoreFormValues => ({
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

/** Someone else saved while these edits were open: who, when and what. */
type Conflict = { section: Section; by: string | null; at: string | null; changed: string[] };

/**
 * Settings' tabs. Store, Receipt and BIR registration are one form, so edits
 * survive switching tabs, but each tab saves only its own fields, against the
 * copy it was loaded from. When someone else saved in the meantime, the edits
 * stay on screen and the admin picks theirs or keeps their own. Store setup
 * saves on its own, switch by switch; This device is `device`.
 */
export function StoreDetailsTabs({
  settings,
  tab,
  onTabChange,
  device,
}: {
  settings: StoreSettings;
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  device: ReactNode;
}) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { refetch } = useStoreSettings();
  const printer = useReceiptPrinter();
  // The details as last loaded or saved: what Discard goes back to, and what a save says it's based on.
  const [saved, setSaved] = useState(settings.store);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  // Fields a Discard just put back, flashed so it's clear what was undone.
  const [scope, animateFields] = useAnimate<HTMLDivElement>();

  // ✓ Saved shows on the tab just saved for a moment before its save bar leaves.
  const [justSaved, setJustSaved] = useState<Section | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  // From lg up the save bar only shows with changes; below it's always there (with Preview).
  const wide = useMediaQuery("(min-width: 1024px)");

  const form = useForm<StoreFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toForm(settings.store),
    // Limits show as they're crossed, not only after Save.
    mode: "onChange",
  });
  const {
    register,
    control,
    trigger,
    getValues,
    setValue,
    getFieldState,
    resetField,
    formState: { errors, dirtyFields },
  } = form;

  // The logo lives outside the form: it's uploaded on its own, and the Store tab saves its File id.
  const [logo, setLogo] = useState({ fileId: settings.store.logoFileId, url: settings.store.logoUrl });
  // The image as picked, for the before/after view; gone once the logo is discarded or removed.
  const [original, setOriginal] = useState<string | null>(null);
  const logoUpload = usePhotoUpload({ prepare: asIs, path: "/api/uploads/store-logo" });
  const logoChanged = logo.fileId !== saved.logoFileId;

  // The part of the receipt the field being edited prints, outlined in the preview for a moment.
  const [highlight, setHighlight] = useState<ReceiptPart | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function point(event: SyntheticEvent) {
    const part = (event.target as HTMLElement).closest("[data-part]")?.getAttribute("data-part");
    if (!part) return;
    setHighlight(part as ReceiptPart);
    clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
  }
  useEffect(() => () => clearTimeout(highlightTimer.current), []);

  const changes = (section: Section) =>
    SECTION_FIELDS[section].filter((key) => dirtyFields[key]).length + (section === "store" && logoChanged ? 1 : 0);
  const anyChanges = SECTIONS.some((section) => changes(section) > 0);
  useLeaveGuard(anyChanges);

  const save = useMutation({
    mutationFn: (input: StoreProfileInput) => settingsService.updateStore(session!.accessToken, input),
  });

  /** Shows the printer-ready logo at once and uploads it in the background. On failure the previous one comes back. */
  const pickLogo = useCallback(
    async (file: File) => {
      const previous = { logo, original };
      try {
        const ready = await prepareLogo(file);
        setOriginal(URL.createObjectURL(file));
        setLogo({ fileId: previous.logo.fileId, url: URL.createObjectURL(ready) });
        const fileId = await logoUpload.upload(new File([ready], "logo.png", { type: ready.type }));
        setLogo((current) => ({ ...current, fileId }));
        if (previous.original) URL.revokeObjectURL(previous.original);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLogo(previous.logo);
        setOriginal(previous.original);
        toast.error(
          error instanceof PhotoError || error instanceof PhotoUploadError || error instanceof ApiError
            ? error.message
            : "Couldn't upload the logo. Please try again.",
        );
      }
    },
    [logo, original, logoUpload],
  );

  function removeLogo() {
    logoUpload.cancel();
    setLogo({ fileId: null, url: null });
    setOriginal(null);
  }

  /** The store as it was just saved: the form's new baseline for these fields. */
  function settle(store: StoreProfile, fields: FormKey[]) {
    setSaved(store);
    queryClient.setQueryData<StoreSettings>(["store-settings"], (old) => old && { ...old, store });
    const fresh = toForm(store);
    for (const key of fields) resetField(key, { defaultValue: fresh[key] });
  }

  /**
   * Someone else's save becomes the baseline: fields not being edited show
   * theirs, and edits stay on screen as changes from theirs (so Save sends them
   * against the current copy, and Discard goes back to theirs).
   */
  function rebase(theirs: StoreProfile) {
    const fresh = toForm(theirs);
    const mine = getValues();
    for (const key of ALL_FIELDS) {
      const editing = getFieldState(key).isDirty;
      resetField(key, { defaultValue: fresh[key] });
      if (editing) setValue(key, mine[key], { shouldDirty: true, shouldValidate: true });
    }
    setSaved(theirs);
    queryClient.setQueryData<StoreSettings>(["store-settings"], (old) => old && { ...old, store: theirs });
    if (!logoChanged) setLogo({ fileId: theirs.logoFileId, url: theirs.logoUrl });
  }

  async function onConflict(section: Section, error: ApiError) {
    const { data } = await refetch();
    if (!data) {
      toast.error(error.message);
      return;
    }
    const before = toForm(saved);
    const after = toForm(data.store);
    const changed = ALL_FIELDS.filter((key) => before[key] !== after[key]).map((key) => FIELD_LABELS[key]);
    if (saved.logoFileId !== data.store.logoFileId) changed.push("logo");
    rebase(data.store);
    setConflict({ section, by: data.store.updatedBy?.name ?? null, at: data.store.updatedAt, changed });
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
        setConflict(null);
        setJustSaved(section);
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setJustSaved(null), 1500);
        toast.success("Saved. New receipts will show it.");
      },
      onError: (error) => {
        if (error instanceof ApiError && error.status === 409) void onConflict(section, error);
        else toast.error(error instanceof ApiError ? error.message : "Couldn't save. Please try again.");
      },
    });
  }

  function discard(section: Section) {
    const undone = SECTION_FIELDS[section].filter((key) => dirtyFields[key]);
    for (const key of SECTION_FIELDS[section]) resetField(key);
    // A short fade on each field that went back, so it's clear what Discard undid.
    if (undone.length > 0) {
      const targets = scope.current?.querySelectorAll(
        undone.map((key) => `[data-part="${key}"] :is(input, textarea, [role="switch"])`).join(", "),
      );
      if (targets?.length) void animateFields(targets, { opacity: [0.3, 1] }, { duration: 0.45, ease: EASE });
    }
    if (section === "store") {
      logoUpload.cancel();
      setLogo({ fileId: saved.logoFileId, url: saved.logoUrl });
      setOriginal(null);
    }
    if (conflict?.section === section) setConflict(null);
  }

  // Ctrl+S (⌘S) saves the open tab, instead of the browser saving the page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s" || !isSection(tab)) return;
      event.preventDefault();
      if (changes(tab) > 0 && !save.isPending && !logoUpload.uploading) void saveSection(tab);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const lastChanged = saved.updatedAt
    ? `Last changed${saved.updatedBy ? ` by ${saved.updatedBy.name}` : ""}, ${formatDateTime(saved.updatedAt)}`
    : "Not saved yet: receipts show the defaults.";

  const preview = (
    <ReceiptPreview
      control={control}
      store={saved}
      logo={logo}
      vatRegistered={settings.vatRegistered}
      highlight={highlight}
      onTestPrint={(sale, store) => printer.print(sale, { sample: true, store })}
    />
  );

  /** A tab of the details form: its fields, the receipt preview beside them, and its own save bar. */
  const section = (name: Section, title: string, description: string, fields: ReactNode, extra?: ReactNode) => (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
      <Card>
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
            onFocus={point}
            onInput={point}
            onSubmit={(event) => {
              event.preventDefault();
              void saveSection(name);
            }}
          >
            <FieldGroup>{fields}</FieldGroup>
            {extra}
            <AnimatePresence initial={false}>
              {conflict?.section === name && (
                <motion.div
                  key="conflict"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: DURATION.base, ease: EASE }}
                >
                  <ConflictNotice
                    conflict={conflict}
                    saving={save.isPending}
                    onTakeTheirs={() => discard(name)}
                    onKeepMine={() => void saveSection(name)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <SaveBar
              changes={changes(name)}
              saving={save.isPending || logoUpload.uploading}
              justSaved={justSaved === name}
              wide={wide}
              onDiscard={() => discard(name)}
              onPreview={() => setPreviewOpen(true)}
            />
          </form>
        </CardContent>
      </Card>
      {/* Beside the form on wide screens, staying in view (and scrolling on its own when taller than it). */}
      <aside
        aria-label="Receipt preview"
        className="hidden w-[calc(72mm+3.5rem)] lg:sticky lg:top-[calc(var(--app-header-height,0px)_+_1.5rem)] lg:block lg:max-h-[calc(var(--page-height,100svh)_-_1.5rem)] lg:overflow-y-auto"
      >
        {preview}
      </aside>
    </div>
  );

  const textField = (key: TextKey, label: string, props: { placeholder?: string; description?: ReactNode; rows?: number }) => (
    <Field data-part={key} data-invalid={!!errors[key]}>
      <FieldLabel htmlFor={`store-${key}`}>{label}</FieldLabel>
      {props.rows ? (
        <Textarea
          id={`store-${key}`}
          rows={props.rows}
          placeholder={props.placeholder}
          aria-invalid={!!errors[key]}
          aria-describedby={`store-${key}-count`}
          {...register(key)}
        />
      ) : (
        <Input
          id={`store-${key}`}
          placeholder={props.placeholder}
          aria-invalid={!!errors[key]}
          className="pointer-coarse:h-10"
          {...register(key)}
        />
      )}
      {(props.description || props.rows) && (
        <div className="flex items-start justify-between gap-3">
          {props.description ? <FieldDescription>{props.description}</FieldDescription> : <span />}
          {props.rows && <CharCount id={`store-${key}-count`} control={control} name={key} />}
        </div>
      )}
      <FieldError errors={[errors[key]]} />
    </Field>
  );

  const tabTrigger = (value: SettingsTab, icon: ReactNode, label: string) => {
    const unsaved = isSection(value) ? changes(value) : 0;
    return (
      <MotionTabsTrigger value={value} className="px-3 pointer-coarse:px-4">
        {icon}
        {label}
        <AnimatePresence initial={false}>
          {unsaved > 0 && (
            <motion.span
              key="unsaved"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: DURATION.fast }}
              className="flex"
            >
              <Badge className="tabular-nums">
                {/* The number pops a little each time it changes. */}
                <motion.span key={unsaved} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={SPRING}>
                  {unsaved}
                </motion.span>
                <span className="sr-only"> unsaved {unsaved === 1 ? "change" : "changes"}</span>
              </Badge>
            </motion.span>
          )}
        </AnimatePresence>
      </MotionTabsTrigger>
    );
  };

  return (
    <MotionTabs
      ref={scope}
      value={tab}
      order={SETTINGS_TABS}
      onValueChange={(value) => onTabChange(value as SettingsTab)}
    >
      {/* Edits are kept when switching tabs; a badge counts each tab's unsaved ones. Scrolls sideways on phones. */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <TabsList aria-label="Settings sections" className="pointer-coarse:h-11!">
          {tabTrigger("store", <Store />, "Store")}
          {tabTrigger("receipt", <ReceiptIcon />, "Receipt")}
          {tabTrigger("bir", <ScrollText />, "BIR registration")}
          {tabTrigger("setup", <Settings2 />, "Store setup")}
          {tabTrigger("device", <MonitorSmartphone />, "This device")}
        </TabsList>
      </div>

      <MotionTabsContent value="store" className="pt-2">
        {section(
          "store",
          "Store",
          "Who the store is, at the top of every receipt.",
          <>
            <LogoField
              printed={logo.url}
              original={original}
              uploading={logoUpload.uploading}
              progress={logoUpload.progress}
              pasteActive={tab === "store"}
              onPick={(file) => void pickLogo(file)}
              onRemove={removeLogo}
            />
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
      </MotionTabsContent>

      <MotionTabsContent value="receipt" className="pt-2">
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
      </MotionTabsContent>

      <MotionTabsContent value="bir" className="pt-2">
        {section(
          "bir",
          "BIR registration",
          "Copy these from the store's BIR registration, as your accountant says the invoice must show them. Blank ones aren't printed.",
          <>
            {BIR_FIELDS.map((field) => (
              <Fragment key={field.key}>
                {textField(field.key, field.label, {
                  placeholder: field.placeholder,
                  description: (
                    <>
                      {field.description} <span className="text-foreground/70">{field.help}</span>
                    </>
                  ),
                  rows: "multiline" in field ? 3 : undefined,
                })}
              </Fragment>
            ))}
            {settings.vatRegistered && (
              <Controller
                control={control}
                name="showZeroRated"
                render={({ field }) => (
                  <Field data-part="showZeroRated" orientation="horizontal">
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
          <Collapsible className="mt-6 rounded-2xl border">
            <CollapsibleTrigger
              render={<Button type="button" variant="ghost" className="group w-full justify-between pointer-coarse:h-11" />}
            >
              Still to confirm with your accountant
              <ChevronDown data-icon="inline-end" className="transition-transform group-data-panel-open:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              {/* Mounted on open, so the items come in one after another each time (no height animation). */}
              <ul className="flex list-disc flex-col gap-1 px-4 pb-3 pl-8 text-sm text-muted-foreground">
                {ACCOUNTANT_CHECKLIST.map((item, i) => (
                  <motion.li
                    key={item}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: DURATION.base, ease: EASE, delay: i * 0.05 }}
                  >
                    {item}
                  </motion.li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>,
        )}
      </MotionTabsContent>

      <MotionTabsContent value="setup" className="pt-2">
        <div className="flex flex-col gap-4">
          <StoreSetupSection settings={settings} />
          <StorePreferencesSection settings={settings} />
        </div>
      </MotionTabsContent>

      <MotionTabsContent value="device" className="pt-2">
        {device}
      </MotionTabsContent>

      {/* Phones and tablets: the preview is a sheet, opened from the bar at the bottom. */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="flex max-h-[90svh] flex-col lg:hidden">
          <SheetHeader className="border-b pr-14">
            <SheetTitle>Receipt preview</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto p-4">
            <div className="mx-auto w-full max-w-[calc(72mm+3.5rem)]">{preview}</div>
          </div>
        </SheetContent>
      </Sheet>
      {printer.printArea}
    </MotionTabs>
  );
}

/** "12 / 300" under a multi-line field: the limit before it's crossed. */
function CharCount({ id, control, name }: { id: string; control: Control<StoreFormValues>; name: TextKey }) {
  const length = (useWatch({ control, name }) ?? "").trim().length;
  const max = LIMITS[name];
  return (
    <span
      id={id}
      className={cn("shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums", length > max && "text-destructive")}
    >
      <span className="sr-only">Characters used: </span>
      {length} / {max}
    </span>
  );
}

/** Someone else saved while these edits were open. The edits are still on screen: keep them or take theirs. */
function ConflictNotice({
  conflict,
  saving,
  onTakeTheirs,
  onKeepMine,
}: {
  conflict: Conflict;
  saving: boolean;
  onTakeTheirs: () => void;
  onKeepMine: () => void;
}) {
  const who = conflict.by ?? "Someone else";
  const when = conflict.at ? `, ${formatDateTime(conflict.at)}` : "";
  return (
    <Alert className="mt-6">
      <AlertTitle>
        {who} saved the store&apos;s details while you were editing{when}.
      </AlertTitle>
      <AlertDescription>
        <p>
          {conflict.changed.length > 0 ? `They changed: ${conflict.changed.join(", ")}. ` : ""}
          Your edits on this tab are still here. Fields you weren&apos;t editing now show theirs.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="pointer-coarse:h-10" disabled={saving} onClick={onTakeTheirs}>
            Reload theirs
          </Button>
          <Button type="button" size="sm" className="pointer-coarse:h-10" disabled={saving} onClick={onKeepMine}>
            Save mine anyway
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

const popIn = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { duration: DURATION.fast },
};

/**
 * Sticks to the bottom of the tab: how many changes, Discard and Save once
 * there are some. On phones and tablets it's always there, with the Preview;
 * from lg up it slides in with the first change and away once saved, after
 * showing ✓ Saved for a moment. Saving starts on the click; only the
 * confirmation animates.
 */
function SaveBar({
  changes,
  saving,
  justSaved,
  wide,
  onDiscard,
  onPreview,
}: {
  changes: number;
  saving: boolean;
  justSaved: boolean;
  wide: boolean;
  onDiscard: () => void;
  onPreview: () => void;
}) {
  const visible = !wide || changes > 0 || justSaved;
  const status =
    changes === 0 ? (
      "All changes saved"
    ) : (
      <>
        <AnimatedNumber value={changes} format={String} duration={0.3} /> unsaved{" "}
        {changes === 1 ? "change" : "changes"}
      </>
    );

  return (
    <AnimatePresence initial={false}>
      {visible && (
        // Edge to edge of the card (its padding is --card-spacing), so it reads as the card's footer.
        <motion.div
          key="save-bar"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: DURATION.base, ease: EASE }}
          className="sticky bottom-0 z-10 -mx-(--card-spacing) mt-6 flex flex-wrap items-center justify-between gap-3 border-t bg-card/95 px-(--card-spacing) py-3 backdrop-blur"
        >
          <span className="text-sm text-muted-foreground" role="status">
            {status}
          </span>
          <div className="flex gap-2">
            {!wide && (
              <Button type="button" variant="outline" className="pointer-coarse:h-11" onClick={onPreview}>
                <Eye data-icon="inline-start" />
                Preview
              </Button>
            )}
            <AnimatePresence mode="popLayout" initial={false}>
              {changes > 0 ? (
                <motion.div key="actions" {...popIn} className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="pointer-coarse:h-11"
                    disabled={saving}
                    onClick={onDiscard}
                  >
                    Discard
                  </Button>
                  <Button
                    type="submit"
                    className="pointer-coarse:h-11"
                    disabled={saving}
                    aria-keyshortcuts="Control+S Meta+S"
                  >
                    {saving && <Spinner data-icon="inline-start" />}
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </motion.div>
              ) : justSaved ? (
                <motion.span
                  key="saved"
                  {...popIn}
                  className="flex h-8 items-center gap-1.5 px-2 text-sm font-medium text-success pointer-coarse:h-11"
                >
                  <Check className="size-4" />
                  Saved
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
