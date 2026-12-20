"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { animate, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, RotateCw, SettingsIcon } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLeaveGuard } from "@/lib/leave-guard";
import { SPRING } from "@/lib/motion";
import { StaticModals, useStaticModals } from "@/lib/modal-frame";
import { cn } from "@/lib/utils";
import { ProfileSettings, SecuritySettings } from "@/features/auth/components/account-view";
import { useMe } from "@/features/auth/hooks/use-me";
import { MEMBERSHIP_ROLE_LABELS, ROLE_LABELS } from "@/features/auth/types";
import { useStoreSettings } from "@/features/products/hooks/use-store-settings";
import { useReceiptPrinter } from "@/features/receipts/hooks/use-receipt-printer";
import { sampleSale } from "@/features/receipts/lib/sample-sale";
import { useSettingsModal } from "../hooks/use-settings-modal";
import {
  SETTINGS_GROUPS,
  SETTINGS_MENU,
  categoriesFor,
  categoryInfo,
  isSettingsCategory,
  type SettingsCategory,
  type SettingsCategoryInfo,
} from "../lib/categories";
import { BusinessSettings } from "@/features/businesses/components/business-settings";
import { AppearanceSettings } from "./appearance-settings";
import { PrinterAndRegisterSettings } from "./device-settings";
import { StoreDetailsPanel, type StoreSection } from "./store-details-form";
import { StorePreferencesSection } from "./store-preferences-section";
import { StoreSetupSection } from "./store-setup-section";
import { readPreference, savePreference } from "@/lib/consent";

/** The category last opened on this device: where the gear opens next time. A convenience only. */
const LAST_KEY = "cafton.settings.category";
const STORE_SECTIONS: StoreSection[] = ["store", "receipt", "bir"];
const isStoreSection = (c: SettingsCategory): c is StoreSection => (STORE_SECTIONS as string[]).includes(c);

function readLast(): SettingsCategory | null {
  try {
    const saved = readPreference(LAST_KEY);
    return isSettingsCategory(saved) ? saved : null;
  } catch {
    return null;
  }
}

/**
 * The setting cards the categories reuse, drawn as the reference's flat
 * sections inside the modal: no card chrome, a divider above each, and its
 * title as a muted label. One place, so no category needs its own layout.
 */
const FLAT_SECTIONS = cn(
  "[&_[data-slot=card]]:gap-4 [&_[data-slot=card]]:rounded-none [&_[data-slot=card]]:border-t [&_[data-slot=card]]:bg-transparent [&_[data-slot=card]]:pt-5 [&_[data-slot=card]]:pb-1 [&_[data-slot=card]]:shadow-none [&_[data-slot=card]]:ring-0 [&_[data-slot=card]]:[--card-spacing:0px]",
  "[&_[data-slot=card-title]]:text-sm [&_[data-slot=card-title]]:font-medium [&_[data-slot=card-title]]:text-muted-foreground",
);

/**
 * Settings (#128), as a modal over whatever page you're on, opened from the
 * header's gear and kept in the URL (`?settings=<category>`). Mounted once in
 * the dashboard layout.
 *
 * Left: who you are, then the categories in groups (Account and This device
 * for everyone, Store for admins). Right: the category's settings, with its
 * Discard / Save in the footer when it saves as a form. Any category can be
 * opened in any order. Categories visited stay mounted while the modal is
 * open, so edits survive switching; closing with unsaved edits asks first.
 * Phones get the whole screen: the category list, then a category with a way
 * back.
 */
export function SettingsModal() {
  const pathname = usePathname();
  const modal = useSettingsModal();
  const { data: me } = useMe();
  // Over the Register nothing moves (#47).
  if (!me) return null;
  const content = <SettingsDialog modal={modal} isAdmin={me.role === "ADMIN"} />;
  return pathname === ROUTES.register ? <StaticModals>{content}</StaticModals> : content;
}

function SettingsDialog({ modal, isAdmin }: { modal: ReturnType<typeof useSettingsModal>; isAdmin: boolean }) {
  const { value, isOpen, show, close } = modal;
  const isMobile = useIsMobile();
  const still = useStaticModals();
  const reduce = useReducedMotion();
  const categories = categoriesFor(isAdmin);
  const allowed = (c: SettingsCategory | null): c is SettingsCategory => !!c && categories.some((x) => x.id === c);

  const [last, setLast] = useState<SettingsCategory | null>(readLast);
  const requested = isSettingsCategory(value) && allowed(value) ? value : null;
  const category: SettingsCategory = requested ?? (allowed(last) ? last : "profile");
  const info = categoryInfo(category);
  // Phones open on the list; a category then fills the screen.
  const showingList = isMobile && !requested;

  // The category last opened: where Settings reopens, and where Back's "keep editing" returns to.
  if (requested && requested !== last) setLast(requested);
  useEffect(() => {
    if (!requested) return;
    // Remembered on the device only with consent to preferences.
    savePreference(LAST_KEY, requested);
  }, [requested]);

  // Categories opened since Settings opened stay mounted, so their edits survive switching.
  const [visited, setVisited] = useState<SettingsCategory[]>([]);
  if (isOpen && !showingList && !visited.includes(category)) setVisited([...visited, category]);

  // Unsaved changes per category, as the forms report them.
  const [dirty, setDirty] = useState<Partial<Record<SettingsCategory, number>>>({});
  const report = useCallback(
    (id: SettingsCategory, count: number) => setDirty((d) => ((d[id] ?? 0) === count ? d : { ...d, [id]: count })),
    [],
  );
  const onStoreChanges = useCallback(
    (counts: Record<StoreSection, number>) =>
      setDirty((d) => (STORE_SECTIONS.every((s) => (d[s] ?? 0) === counts[s]) ? d : { ...d, ...counts })),
    [],
  );
  const onPurchasingDirty = useCallback((d: boolean) => report("purchasing", d ? 1 : 0), [report]);
  const onSecurityDirty = useCallback((d: boolean) => report("security", d ? 1 : 0), [report]);
  const unsaved = categories.filter((c) => (dirty[c.id as SettingsCategory] ?? 0) > 0);
  useLeaveGuard(unsaved.length > 0);

  // Closing (X, Esc, outside, or Back) with unsaved edits asks first. Back has
  // already left the URL by then, so Settings stays open and the URL comes back.
  const [confirming, setConfirming] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  if (isOpen && discarding) setDiscarding(false);
  const held = !isOpen && unsaved.length > 0 && !discarding;
  if (held && !confirming) setConfirming(true);
  useEffect(() => {
    if (held) show(last ?? "profile");
  }, [held, show, last]);

  function reset() {
    setVisited([]);
    setDirty({});
  }
  function requestClose() {
    if (unsaved.length > 0) setConfirming(true);
    else close();
  }
  function discardAndClose() {
    setDiscarding(true);
    setConfirming(false);
    setDirty({});
    close();
  }

  // The store's own settings (and the printer test, which prints this store's sample receipt).
  const store = useStoreSettings();
  const printer = useReceiptPrinter();
  const testPrint = store.data
    ? () => printer.print(sampleSale(store.data!.vatRegistered), { sample: true })
    : undefined;

  // The footer, for the form categories to put their Discard / Save in.
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);

  // A new category fades in and starts at its top.
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = content.current?.querySelector<HTMLElement>(`[data-category="${category}"]`);
    const body = content.current?.closest<HTMLElement>('[data-slot="dialog-body"]');
    if (body) body.scrollTop = 0;
    if (panel && !still && !reduce) animate(panel, { opacity: [0, 1] }, { duration: 0.18 });
  }, [category, still, reduce]);

  const panel = (id: SettingsCategory, node: ReactNode) =>
    visited.includes(id) && (
      <div key={id} data-category={id} hidden={category !== id}>
        {node}
      </div>
    );
  const storeContent = (node: (settings: NonNullable<typeof store.data>) => ReactNode) =>
    store.data ? (
      node(store.data)
    ) : store.isError ? (
      <StoreSettingsError retrying={store.isRefetching} onRetry={() => void store.refetch()} />
    ) : (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-2/3" />
      </div>
    );

  return (
    <>
      <Dialog
        open={isOpen || held}
        onOpenChange={(next) => !next && requestClose()}
        // Forgotten once it has finished closing, so the content doesn't vanish mid-fade.
        onOpenChangeComplete={(open) => !open && reset()}
      >
        <DialogContent
          className={cn(
            "h-[min(46rem,calc(100svh-2rem))] flex-row sm:max-w-[min(64rem,calc(100%-2rem))]",
            "max-sm:h-svh max-sm:max-h-svh max-sm:max-w-full max-sm:rounded-none max-sm:ring-0",
          )}
        >
          <SettingsNav
            categories={categories}
            active={showingList ? null : category}
            dirty={dirty}
            className={cn(isMobile && !showingList && "hidden")}
            onPick={show}
          />

          <div className={cn("flex min-w-0 flex-1 flex-col", showingList && "hidden")}>
            <DialogHeader>
              <div className="flex items-center gap-1">
                {isMobile && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-ml-2"
                    aria-label="All settings"
                    onClick={() => show(SETTINGS_MENU)}
                  >
                    <ChevronLeft />
                  </Button>
                )}
                <DialogTitle className="text-lg">{info.label}</DialogTitle>
              </div>
              <DialogDescription>{info.description}</DialogDescription>
            </DialogHeader>

            <DialogBody className={cn("gap-0", FLAT_SECTIONS)}>
              <div ref={content} className="min-w-0">
                {panel("profile", <ProfileSettings />)}
                {panel("security", <SecuritySettings onDirty={onSecurityDirty} />)}
                {panel("business", <BusinessSettings />)}
                {panel("appearance", <AppearanceSettings />)}
                {panel("printer", <PrinterAndRegisterSettings onTestPrint={testPrint} />)}
                {isAdmin && visited.some(isStoreSection) && (
                  <div
                    data-category={isStoreSection(category) ? category : undefined}
                    hidden={!isStoreSection(category)}
                  >
                    {storeContent((settings) => (
                      <StoreDetailsPanel
                        settings={settings}
                        section={isStoreSection(category) ? category : null}
                        footer={footer}
                        onChanges={onStoreChanges}
                      />
                    ))}
                  </div>
                )}
                {isAdmin &&
                  panel(
                    "store-setup",
                    storeContent((settings) => <StoreSetupSection settings={settings} />),
                  )}
                {isAdmin &&
                  panel(
                    "purchasing",
                    storeContent((settings) => (
                      <StorePreferencesSection
                        settings={settings}
                        active={category === "purchasing"}
                        footer={footer}
                        onDirty={onPurchasingDirty}
                      />
                    )),
                  )}
              </div>
            </DialogBody>

            {"form" in info && info.form && <DialogFooter ref={setFooter} />}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              {unsaved.length > 0
                ? `Not saved yet: ${unsaved.map((c) => c.label).join(", ")}.`
                : "What you changed hasn't been saved."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={discardAndClose}>
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {printer.printArea}
    </>
  );
}

/**
 * The left panel: you (with Edit, to Profile), then each group's categories.
 * The open one has a soft highlight that slides between them; a badge counts
 * a category's unsaved changes. Up and Down move between categories.
 */
function SettingsNav({
  categories,
  active,
  dirty,
  className,
  onPick,
}: {
  categories: readonly SettingsCategoryInfo[];
  active: SettingsCategory | null;
  dirty: Partial<Record<SettingsCategory, number>>;
  className?: string;
  onPick: (category: SettingsCategory) => void;
}) {
  const { data: me } = useMe();
  const still = useStaticModals();

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-settings-item]"));
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    event.preventDefault();
    items[(at + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  }

  return (
    <nav
      aria-label="Settings"
      onKeyDown={onKeyDown}
      className={cn(
        "flex w-full shrink-0 flex-col gap-5 overflow-y-auto border-r bg-muted/50 p-4 sm:w-72",
        className,
      )}
    >
      <div className="flex items-center gap-2 px-2 pt-1 pr-12 sm:pr-2">
        <SettingsIcon className="size-4 text-muted-foreground" />
        <span className="font-heading text-sm font-medium text-muted-foreground">Settings</span>
      </div>

      {me && (
        <div className="flex items-center gap-3 px-2">
          <PersonAvatar name={me.name} email={me.email} seed={me.id} className="size-10" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{me.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {me.membershipRole ? MEMBERSHIP_ROLE_LABELS[me.membershipRole] : ROLE_LABELS[me.role]}
              {me.business && ` · ${me.business.name}`}
            </span>
          </div>
          <Button size="sm" variant="secondary" onClick={() => onPick("profile")}>
            Edit
          </Button>
        </div>
      )}

      {SETTINGS_GROUPS.map((group) => {
        const items = categories.filter((c) => c.group === group.id);
        if (items.length === 0) return null;
        return (
          <div key={group.id} className="flex flex-col gap-1">
            <span className="px-2 text-xs font-medium text-muted-foreground">{group.label}</span>
            <ul className="flex flex-col gap-0.5">
              {items.map((c) => {
                const id = c.id as SettingsCategory;
                const on = active === id;
                const count = dirty[id] ?? 0;
                const Icon = c.icon;
                return (
                  <li key={id}>
                    <Button
                      variant="ghost"
                      data-settings-item
                      aria-current={on ? "page" : undefined}
                      onClick={() => onPick(id)}
                      className={cn(
                        "relative isolate h-9 w-full justify-start gap-3 px-2 font-normal pointer-coarse:h-11",
                        on && "font-medium hover:bg-transparent",
                      )}
                    >
                      {on && (
                        <motion.span
                          layoutId={still ? undefined : "settings-nav-active"}
                          transition={SPRING}
                          aria-hidden
                          className="absolute inset-0 -z-10 rounded-[inherit] bg-background shadow-xs ring-1 ring-foreground/5"
                        />
                      )}
                      <Icon className="text-muted-foreground" />
                      <span className="truncate">{c.label}</span>
                      {count > 0 && (
                        <Badge className="ml-auto tabular-nums">
                          {count}
                          <span className="sr-only"> unsaved {count === 1 ? "change" : "changes"}</span>
                        </Badge>
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function StoreSettingsError({ retrying, onRetry }: { retrying: boolean; onRetry: () => void }) {
  return (
    <Empty className="border border-dashed p-6">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SettingsIcon />
        </EmptyMedia>
        <EmptyTitle>Couldn&apos;t load the store&apos;s settings</EmptyTitle>
        <EmptyDescription>Check the connection, then try again.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" disabled={retrying} onClick={onRetry}>
          {retrying ? <Spinner data-icon="inline-start" /> : <RotateCw data-icon="inline-start" />}
          {retrying ? "Trying again…" : "Retry"}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
