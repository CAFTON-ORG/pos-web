"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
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
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { ROUTES } from "@/constants/routes";
import { setConsent, setCookieSettingsOpen, useConsent, useCookieSettingsOpen } from "@/lib/consent";
import { cn } from "@/lib/utils";

/**
 * Cookie consent, on every page (root layout): a card in the corner until
 * the visitor chooses, and the Cookie settings dialog, which any "Cookie
 * settings" link opens again later. The card doesn't block the page; until a
 * choice is made, preferences aren't saved (see lib/consent.ts).
 */
export function CookieConsent() {
  const consent = useConsent();
  const open = useCookieSettingsOpen();
  // Nothing renders until the device's choice is read, so a decided visitor never sees the card flash.
  const undecided = consent === null;

  return (
    <>
      {undecided && !open && (
        <section
          aria-labelledby="cookie-consent-title"
          className="fixed inset-x-3 bottom-3 z-50 flex flex-col gap-3 rounded-2xl border bg-popover p-4 text-popover-foreground shadow-2xl shadow-shade/20 sm:right-auto sm:bottom-4 sm:left-4 sm:max-w-sm"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted">
              <Cookie aria-hidden className="size-4" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 id="cookie-consent-title" className="text-sm font-semibold">
                Cookies on this device
              </h2>
              <p className="text-sm text-pretty text-muted-foreground">
                We keep you signed in and keep your unfinished sales safe. With your OK, we&apos;ll also remember your
                appearance and device settings.{" "}
                <Link href={ROUTES.privacy} className="font-medium text-foreground underline underline-offset-4">
                  Privacy &amp; cookies
                </Link>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setConsent(true)}>
              Accept all
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConsent(false)}>
              Essential only
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCookieSettingsOpen(true)}>
              Settings
            </Button>
          </div>
        </section>
      )}

      <Dialog open={open} onOpenChange={setCookieSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          {/* Remounted on each opening, so it starts from the choice already made. */}
          {open && <CookieSettingsForm preferences={consent !== "unknown" && consent?.preferences === true} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CookieSettingsForm({ preferences: initial }: { preferences: boolean }) {
  const id = useId();
  const [preferences, setPreferences] = useState(initial);

  function save(allow: boolean) {
    setConsent(allow);
    setCookieSettingsOpen(false);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cookie settings</DialogTitle>
        <DialogDescription>
          Choose what this device may keep. You can change it any time from Cookie settings at the bottom of the home
          page or on Privacy &amp; cookies.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup className="gap-5">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={`${id}-essential`}>Essential</FieldLabel>
              <FieldDescription>
                Keeps you signed in, and keeps the Register&apos;s unfinished and held sales and your store on this
                device. Always on: the app doesn&apos;t work without them.
              </FieldDescription>
            </FieldContent>
            <Switch id={`${id}-essential`} checked disabled aria-describedby={`${id}-always`} />
            <span id={`${id}-always`} className="sr-only">
              Always on
            </span>
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={`${id}-preferences`}>Preferences</FieldLabel>
              <FieldDescription>
                Remembers your mode, colors, fonts and text size, receipt printer, scan sound, full screen, and what you
                had open. Off: they apply until you reload the page.
              </FieldDescription>
            </FieldContent>
            <Switch
              id={`${id}-preferences`}
              checked={preferences}
              onCheckedChange={(value) => setPreferences(!!value)}
            />
          </Field>
        </FieldGroup>
        <p className="text-sm text-muted-foreground">
          No analytics, advertising or tracking.{" "}
          <Link
            href={ROUTES.privacy}
            onClick={() => setCookieSettingsOpen(false)}
            className="font-medium text-foreground underline underline-offset-4"
          >
            See everything we keep
          </Link>
        </p>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={() => save(preferences)}>
          Save choices
        </Button>
        <Button onClick={() => save(true)}>Accept all</Button>
      </DialogFooter>
    </>
  );
}

/** Opens Cookie settings: for footers and the privacy page. Looks like the text links around it. */
export function CookieSettingsLink({
  className,
  children = "Cookie settings",
}: {
  className?: string;
  children?: string;
}) {
  return (
    <Button
      variant="link"
      onClick={() => setCookieSettingsOpen(true)}
      className={cn("h-auto p-0 font-normal no-underline hover:no-underline", className)}
    >
      {children}
    </Button>
  );
}

/** Opens Cookie settings, as a button: on the privacy page. */
export function CookieSettingsButton() {
  return (
    <Button variant="outline" onClick={() => setCookieSettingsOpen(true)}>
      <Cookie data-icon="inline-start" />
      Cookie settings
    </Button>
  );
}
