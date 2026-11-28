"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRightLeft, Building2, LayoutGrid, LogOut, Trash2 } from "lucide-react";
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
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/constants/routes";
import { errorMessage } from "@/features/auth/components/form-error";
import { useMe } from "@/features/auth/hooks/use-me";
import { MEMBERSHIP_ROLE_LABELS } from "@/features/auth/types";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { useSettingsModal } from "@/features/settings/hooks/use-settings-modal";
import { openBusinessDialog } from "../lib/business-dialog";
import type { AuthResult } from "@/features/auth/types";
import {
  useDeleteBusiness,
  useLeaveBusiness,
  useMyBusinesses,
  useTransferOwnership,
  useUpdateBusiness,
} from "../hooks/use-businesses";

/** Every IANA zone this browser knows, or a few common ones on an older one. */
function timeZones(current: string) {
  let zones: string[];
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = ["Asia/Manila", "Asia/Singapore", "Asia/Tokyo", "UTC"];
  }
  return zones.includes(current) ? zones : [current, ...zones];
}

/**
 * Settings → Business (pos-web#176): the business itself. Admins rename it
 * and set its time zone; the owner hands it to an admin or deletes it; anyone
 * else can leave. Each action that changes where you work switches the
 * session (to another business, or to the picker).
 */
export function BusinessSettings() {
  const router = useRouter();
  const { data: me } = useMe();
  const business = me?.business;
  const role = me?.membershipRole;
  if (!business || !role) return null;

  /** After handing over, leaving or deleting: where the new session works. */
  function landed(result: AuthResult, message: string) {
    toast.success(message);
    router.push(result.user.business ? ROUTES.dashboard : ROUTES.businesses);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-3 rounded-2xl border p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Building2 className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{business.name}</span>
          <span className="text-sm text-muted-foreground">Your role here</span>
        </div>
        <Badge variant={role === "EMPLOYEE" ? "secondary" : "default"}>{MEMBERSHIP_ROLE_LABELS[role]}</Badge>
      </div>

      {role !== "EMPLOYEE" && <NameAndTimeZone key={business.id} name={business.name} timezone={business.timezone} />}

      <YourBusinesses currentId={business.id} />

      <Separator />

      {role === "OWNER" ? (
        <>
          <TransferOwnership
            onDone={(result) => landed(result, `${business.name} has a new owner. You're an admin now.`)}
          />
          <DeleteBusiness name={business.name} onDone={(result) => landed(result, `${business.name} was deleted.`)} />
        </>
      ) : (
        <LeaveBusiness name={business.name} onDone={(result) => landed(result, `You left ${business.name}.`)} />
      )}
    </div>
  );
}

function NameAndTimeZone({ name: savedName, timezone: savedZone }: { name: string; timezone: string }) {
  const update = useUpdateBusiness();
  const [name, setName] = useState(savedName);
  const [timezone, setTimezone] = useState(savedZone);
  const zones = useMemo(
    () => timeZones(savedZone).map((z) => ({ value: z, label: z.replaceAll("_", " ") })),
    [savedZone],
  );
  const trimmed = name.trim();
  const changed = trimmed !== savedName || timezone !== savedZone;

  function save() {
    if (!trimmed) return;
    update.mutate(
      { ...(trimmed !== savedName && { name: trimmed }), ...(timezone !== savedZone && { timezone }) },
      {
        onSuccess: () => toast.success("Saved."),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <FieldSet>
      <FieldLegend>Name and time zone</FieldLegend>
      <FieldGroup className="gap-4">
        <Field data-invalid={!trimmed || undefined}>
          <FieldLabel htmlFor="business-name">Business name</FieldLabel>
          <Input
            id="business-name"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            className="max-w-sm"
          />
          <FieldDescription>
            Shown in the business switcher and to people you invite. Receipts use Store details.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="business-timezone">Time zone</FieldLabel>
          <Select items={zones} value={timezone} onValueChange={(v) => v && setTimezone(v)}>
            <SelectTrigger id="business-timezone" className="w-full max-w-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {zones.map((zone) => (
                  <SelectItem key={zone.value} value={zone.value}>
                    {zone.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>The business&apos;s local time: when its day starts.</FieldDescription>
        </Field>
        <div className="flex gap-2">
          <Button disabled={!changed || !trimmed || update.isPending} onClick={save}>
            {update.isPending && <Spinner data-icon="inline-start" />}
            Save
          </Button>
          {changed && (
            <Button
              variant="ghost"
              onClick={() => {
                setName(savedName);
                setTimezone(savedZone);
              }}
            >
              Discard
            </Button>
          )}
        </div>
      </FieldGroup>
    </FieldSet>
  );
}

function YourBusinesses({ currentId }: { currentId: string }) {
  const { data } = useMyBusinesses();
  const settings = useSettingsModal();
  const others = (data ?? []).filter((b) => b.id !== currentId);
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel>Your businesses</FieldLabel>
        <FieldDescription>
          {others.length === 0
            ? "This is the only business you work in."
            : `You also work in ${others.map((b) => b.name).join(", ")}.`}
        </FieldDescription>
      </FieldContent>
      <Button
        variant="outline"
        size="sm"
        // Settings steps aside for the businesses modal.
        onClick={() => {
          settings.close();
          openBusinessDialog("all");
        }}
      >
        <LayoutGrid data-icon="inline-start" />
        All businesses
      </Button>
    </Field>
  );
}

function TransferOwnership({ onDone }: { onDone: (result: AuthResult) => void }) {
  const transfer = useTransferOwnership();
  const admins = useEmployees({ role: "ADMIN", status: "ACTIVE", pageSize: 100 });
  const { data: me } = useMe();
  const candidates = (admins.data?.items ?? []).filter((a) => a.membershipRole === "ADMIN" && a.id !== me?.id);
  const items = candidates.map((a) => ({ value: a.membershipId, label: a.name || a.email }));
  const [chosen, setChosen] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const target = candidates.find((a) => a.membershipId === chosen);

  return (
    <Field orientation="horizontal" className="items-start">
      <FieldContent>
        <FieldLabel>Hand the business over</FieldLabel>
        <FieldDescription>
          Make an active admin the owner. You stay on as an admin. Only the owner can delete the business or change
          admins.
        </FieldDescription>
        {candidates.length === 0 ? (
          <p className="text-sm text-muted-foreground">Make someone an admin first, in Employees.</p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            <Select items={items} value={chosen} onValueChange={(v) => setChosen(v ?? null)}>
              <SelectTrigger aria-label="New owner" className="w-full max-w-60">
                <SelectValue placeholder="Pick an admin" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {items.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button variant="outline" disabled={!target} onClick={() => setConfirming(true)}>
              <ArrowRightLeft data-icon="inline-start" />
              Hand over
            </Button>
          </div>
        )}
      </FieldContent>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {target?.name || target?.email} the owner?</AlertDialogTitle>
            <AlertDialogDescription>
              They can then delete the business and change admins. You become an admin. Only they can hand it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={transfer.isPending}
              onClick={() =>
                target &&
                transfer.mutate(target.membershipId, {
                  onSuccess: onDone,
                  onError: (error) => toast.error(errorMessage(error)),
                })
              }
            >
              {transfer.isPending && <Spinner data-icon="inline-start" />}
              Hand over
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Field>
  );
}

function LeaveBusiness({ name, onDone }: { name: string; onDone: (result: AuthResult) => void }) {
  const leave = useLeaveBusiness();
  const [confirming, setConfirming] = useState(false);
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel>Leave this business</FieldLabel>
        <FieldDescription>
          You&apos;re signed out of it. Your past sales keep your name. An admin can invite you again.
        </FieldDescription>
      </FieldContent>
      <Button variant="outline" className="text-destructive" onClick={() => setConfirming(true)}>
        <LogOut data-icon="inline-start" />
        Leave
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              You won&apos;t be able to work in {name} until an admin invites you again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={leave.isPending}
              onClick={() =>
                leave.mutate(undefined, { onSuccess: onDone, onError: (e) => toast.error(errorMessage(e)) })
              }
            >
              {leave.isPending && <Spinner data-icon="inline-start" />}
              Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Field>
  );
}

function DeleteBusiness({ name, onDone }: { name: string; onDone: (result: AuthResult) => void }) {
  const remove = useDeleteBusiness();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === name.trim().toLowerCase();
  return (
    <Field orientation="horizontal" className="items-start rounded-2xl border border-destructive/40 p-4">
      <FieldContent>
        <FieldLabel className="text-destructive">Delete this business</FieldLabel>
        <FieldDescription>
          Everyone in it loses access at once, you included. Its products, stock, sales and reports go with it.
        </FieldDescription>
      </FieldContent>
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        <Trash2 data-icon="inline-start" />
        Delete
      </Button>
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          setConfirming(open);
          if (!open) setTyped("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Everyone who works in {name} is signed out of it and can&apos;t get back in. Type its name to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field>
            <FieldLabel htmlFor="confirm-business-name">Business name</FieldLabel>
            <Input
              id="confirm-business-name"
              value={typed}
              autoComplete="off"
              placeholder={name}
              onChange={(e) => setTyped(e.target.value)}
            />
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={!matches || remove.isPending}
              onClick={() => remove.mutate(typed, { onSuccess: onDone, onError: (e) => toast.error(errorMessage(e)) })}
            >
              {remove.isPending && <Spinner data-icon="inline-start" />}
              Delete business
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Field>
  );
}
