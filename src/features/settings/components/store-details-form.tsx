"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { Check, ChevronDown, Eye } from "lucide-react";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { ApiError } from "@/lib/api/client";
import { useLeaveGuard } from "@/lib/leave-guard";
import { DURATION, EASE } from "@/lib/motion";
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

/** The categories this form covers in the Settings modal. */
export type StoreSection = "store" | "receipt" | "bir";
type Section = StoreSection;

/** Which fields each category saves: one category's Save never sends another's edits. */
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

/** Below this width the preview doesn't fit beside the fields, and opens from the footer's Preview instead. */
const PREVIEW_BESIDE_PX = 672;

/**
 * The store's details in the Settings modal: Store details, Receipt and BIR
 * registration. They're one form, mounted for as long as the modal is open,
 * so edits survive switching categories (even to Appearance and back), but
 * each category saves only its own fields, against the copy it was loaded
 * from. When someone else saved in the meantime, the edits stay on screen and
 * the admin picks theirs or keeps their own.
 *
 * `section` is the category on screen (null while another one is); its Discard
 * / Save go in the modal's footer (`footer`), and the unsaved count of each is
 * reported for the nav (`onChanges`).
 */
export function StoreDetailsPanel({
  settings,
  section: active,
  footer,
  onChanges,
}: {
  settings: StoreSettings;
  section: Section | null;
  footer: HTMLElement | null;
  onChanges: (changes: Record<Section, number>) => void;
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

  // ✓ Saved shows in the footer for a moment after a save.
  const [justSaved, setJustSaved] = useState<Section | null>(null);
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(null), 1500);
    return () => clearTimeout(timer);
  }, [justSaved]);

  // Whether the preview fits beside the fields, from the room the panel actually has.
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!panel || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= PREVIEW_BESIDE_PX));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [panel]);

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

  // The logo lives outside the form: it's uploaded on its own, and Store details saves its File id.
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
  const counts = { store: changes("store"), receipt: changes("receipt"), bir: changes("bir") };
  const anyChanges = counts.store + counts.receipt + counts.bir > 0;
  useLeaveGuard(anyChanges);
  useEffect(() => {
    onChanges({ store: counts.store, receipt: counts.receipt, bir: counts.bir });
  }, [onChanges, counts.store, counts.receipt, counts.bir]);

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
      Object.assign(input, {
        [key]: typeof value === "string" ? (key === "name" ? value.trim() : blankToNull(value)) : value,
      });
    }
    if (section === "store" && logoChanged) input.logoFileId = logo.fileId;

    save.mutate(input, {
      onSuccess: (store) => {
        settle(store, fields);
        if (section === "store") setLogo({ fileId: store.logoFileId, url: store.logoUrl });
        setConflict(null);
        setJustSaved(section);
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

  function onSubmit(event: FormEvent<HTMLDivElement>) {
    const name = (event.target as HTMLElement).getAttribute("data-section") as Section | null;
    if (!name) return;
    event.preventDefault();
    void saveSection(name);
  }

  // Ctrl+S (⌘S) saves the category on screen, instead of the browser saving the page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s" || !active) return;
      event.preventDefault();
      if (changes(active) > 0 && !save.isPending && !logoUpload.uploading) void saveSection(active);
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

  /** A category of the details form: its fields, with the receipt preview beside them when there's room. */
  const section = (name: Section, fields: ReactNode, extra?: ReactNode) => (
    <div className={cn("grid items-start gap-6", wide && "grid-cols-[minmax(0,1fr)_auto]")}>
      <form
        id={`store-form-${name}`}
        data-section={name}
        noValidate
        className="flex min-w-0 flex-col"
        onFocus={point}
        onInput={point}
      >
        <p className="mb-5 text-xs text-muted-foreground">{lastChanged}</p>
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
      </form>
      {/* Beside the fields when there's room, staying in view under the modal's header while they scroll. */}
      {wide && (
        <aside
          aria-label="Receipt preview"
          className="sticky top-[calc(var(--modal-head,0px)+0.5rem)] w-[calc(72mm+3.5rem)]"
        >
          {preview}
        </aside>
      )}
    </div>
  );

  const textField = (
    key: TextKey,
    label: string,
    props: { placeholder?: string; description?: ReactNode; rows?: number },
  ) => (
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

  return (
    // One submit handler for the category forms (each says which it is), also for Save in the footer.
    <div ref={setPanel} className="min-w-0" onSubmit={onSubmit}>
      <div ref={scope}>
        {active === "store" &&
          section(
            "store",
            <>
              <LogoField
                printed={logo.url}
                original={original}
                uploading={logoUpload.uploading}
                progress={logoUpload.progress}
                pasteActive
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

        {active === "receipt" &&
          section(
            "receipt",
            <>
              {textField("receiptHeader", "Extra lines at the top", {
                rows: 2,
                placeholder: "Branch: Quiapo\nOpen 7am–9pm",
                description: "Under the address and phone: a branch name, opening hours.",
              })}
              {textField("receiptFooter", "Message at the bottom", { rows: 2, placeholder: DEFAULT_RECEIPT_FOOTER })}
            </>,
          )}

        {active === "bir" &&
          section(
            "bir",
            <>
              <FieldDescription>
                Copy these from the store&apos;s BIR registration, as your accountant says the invoice must show them.
                Blank ones aren&apos;t printed.
              </FieldDescription>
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
                      <Switch
                        id="store-zero-rated"
                        checked={field.value}
                        onCheckedChange={(on) => field.onChange(!!on)}
                      />
                    </Field>
                  )}
                />
              )}
            </>,
            <Collapsible className="mt-6 rounded-2xl border">
              <CollapsibleTrigger
                render={
                  <Button type="button" variant="ghost" className="group w-full justify-between pointer-coarse:h-11" />
                }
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
      </div>

      {/* Discard / Save for the category on screen, in the modal's footer. */}
      {active &&
        footer &&
        createPortal(
          <SaveActions
            form={`store-form-${active}`}
            changes={changes(active)}
            saving={save.isPending || logoUpload.uploading}
            justSaved={justSaved === active}
            onDiscard={() => discard(active)}
            onPreview={wide ? undefined : () => setPreviewOpen(true)}
          />,
          footer,
        )}

      {/* Without room beside the fields, the preview opens over the modal. */}
      <Dialog open={previewOpen && !!active} onOpenChange={setPreviewOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Receipt preview</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className="mx-auto w-full max-w-[calc(72mm+3.5rem)]">{preview}</div>
          </DialogBody>
        </DialogContent>
      </Dialog>
      {printer.printArea}
    </div>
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:h-10"
            disabled={saving}
            onClick={onTakeTheirs}
          >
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
 * The modal footer's content for a store category: how many changes, Discard
 * and Save once there are some (Save submits the category's form by its id),
 * and ✓ Saved for a moment after saving. Preview, when the receipt doesn't
 * fit beside the fields. Saving starts on the click; only the confirmation
 * animates.
 */
function SaveActions({
  form,
  changes,
  saving,
  justSaved,
  onDiscard,
  onPreview,
}: {
  form: string;
  changes: number;
  saving: boolean;
  justSaved: boolean;
  onDiscard: () => void;
  onPreview?: () => void;
}) {
  const status =
    changes === 0 ? (
      "All changes saved"
    ) : (
      <>
        <AnimatedNumber value={changes} format={String} duration={0.3} /> unsaved {changes === 1 ? "change" : "changes"}
      </>
    );

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground" role="status">
        {status}
      </span>
      <div className="flex gap-2">
        {onPreview && (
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
                variant="outline"
                className="pointer-coarse:h-11"
                disabled={saving}
                onClick={onDiscard}
              >
                Discard
              </Button>
              <Button
                type="submit"
                form={form}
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
    </div>
  );
}
