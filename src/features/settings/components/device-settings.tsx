"use client";

import { motion } from "motion/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { PrinterPrefsFields } from "@/features/receipts/components/printer-settings-dialog";
import { setRegisterFullScreen, useRegisterFullScreen } from "@/features/register/lib/full-screen";
import { setScanSound, useScanSound } from "@/features/register/lib/scan-sound";
import { REGISTER_SHORTCUTS } from "@/features/register/lib/shortcuts";
import { DURATION, EASE } from "@/lib/motion";
import { AppearanceSettings } from "./appearance-settings";
import { PrintTestButton } from "./print-test-button";

/**
 * Everything saved on this device (its browser) rather than for the store:
 * open to everyone, since each counter's cashier sets up its own printer. The
 * Register's Printer, sound and full-screen buttons change the same settings.
 * The cards rise in one after another (the Register itself stays static).
 */
export function DeviceSettings({ onTestPrint }: { onTestPrint?: () => void }) {
  const sound = useScanSound();
  const fullScreen = useRegisterFullScreen();

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        These apply to this device only, and are saved in its browser. Each register has its own.
      </p>
      <Stagger childDelay={0.05} className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <StaggerItem>
            <Card>
              <CardHeader>
                <CardTitle>Receipt printer</CardTitle>
                <CardDescription>The roll in this device&apos;s printer, and whether every sale prints.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <PrinterPrefsFields />
                {onTestPrint && <PrintTestButton className="self-start pointer-coarse:h-11" onPrint={onTestPrint} />}
              </CardContent>
            </Card>
          </StaggerItem>

          <StaggerItem>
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
          </StaggerItem>
        </div>

        <div className="flex flex-col gap-4">
          <StaggerItem>
            <AppearanceSettings />
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardHeader>
                <CardTitle>Keyboard shortcuts</CardTitle>
                <CardDescription>On the Register, with a keyboard or a scanner.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                  {REGISTER_SHORTCUTS.map(({ keys, action }, i) => (
                    <motion.div
                      key={keys}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: DURATION.base, ease: EASE, delay: 0.2 + i * 0.03 }}
                      className="col-span-2 grid grid-cols-subgrid"
                    >
                      <dt>
                        <Kbd>{keys}</Kbd>
                      </dt>
                      <dd className="text-muted-foreground">{action}</dd>
                    </motion.div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </StaggerItem>
        </div>
      </Stagger>
    </div>
  );
}
