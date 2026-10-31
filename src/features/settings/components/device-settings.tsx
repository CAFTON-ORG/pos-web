"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { PrinterPrefsFields } from "@/features/receipts/components/printer-settings-dialog";
import { setRegisterFullScreen, useRegisterFullScreen } from "@/features/register/lib/full-screen";
import { setScanSound, useScanSound } from "@/features/register/lib/scan-sound";
import { REGISTER_SHORTCUTS } from "@/features/register/lib/shortcuts";
import { AppearanceSettings } from "./appearance-settings";

/**
 * Everything saved on this device (its browser) rather than for the store:
 * open to everyone, since each counter's cashier sets up its own printer. The
 * Register's Printer, sound and full-screen buttons change the same settings.
 */
export function DeviceSettings({ onTestPrint }: { onTestPrint?: () => void }) {
  const sound = useScanSound();
  const fullScreen = useRegisterFullScreen();

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        These apply to this device only, and are saved in its browser. Each register has its own.
      </p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Receipt printer</CardTitle>
              <CardDescription>The roll in this device&apos;s printer, and whether every sale prints.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <PrinterPrefsFields />
              {onTestPrint && (
                <Button variant="outline" className="self-start pointer-coarse:h-11" onClick={onTestPrint}>
                  <Printer data-icon="inline-start" />
                  Print test receipt
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Register</CardTitle>
              <CardDescription>How the Register behaves on this device.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col divide-y">
              <Field orientation="horizontal" className="pb-4">
                <FieldContent>
                  <FieldLabel htmlFor="device-sound">Scan sound</FieldLabel>
                  <FieldDescription>
                    A beep when a scan adds an item, and a low one when it doesn&apos;t.
                  </FieldDescription>
                </FieldContent>
                <Switch id="device-sound" checked={sound} onCheckedChange={(on) => setScanSound(!!on)} />
              </Field>
              <Field orientation="horizontal" className="pt-4">
                <FieldContent>
                  <FieldLabel htmlFor="device-full-screen">Full screen</FieldLabel>
                  <FieldDescription>
                    The Register opens without the side nav; tap its expand button to hide the browser&apos;s bars too.
                    F10 on the Register switches it.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id="device-full-screen"
                  checked={fullScreen}
                  onCheckedChange={(on) => setRegisterFullScreen(!!on, { browser: false })}
                />
              </Field>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <AppearanceSettings />
          <Card>
            <CardHeader>
              <CardTitle>Keyboard shortcuts</CardTitle>
              <CardDescription>On the Register, with a keyboard or a scanner.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                {REGISTER_SHORTCUTS.map(({ keys, action }) => (
                  <div key={keys} className="col-span-2 grid grid-cols-subgrid">
                    <dt>
                      <Kbd>{keys}</Kbd>
                    </dt>
                    <dd className="text-muted-foreground">{action}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
