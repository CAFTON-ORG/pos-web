"use client";

import { useRef } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ApiError } from "@/lib/api/client";
import { useRemoveEmployee, useSetEmployeeEnabled, useSignOutEmployee } from "../hooks/use-employee-mutations";
import { displayName, fullDate } from "../lib/format";
import type { Employee } from "../types";

export type AccessAction = "disable" | "enable" | "sign-out" | "remove";

const COPY: Record<
  AccessAction,
  { title: string; confirm: string; pending: string; done: (name: string) => string }
> = {
  disable: {
    title: "Disable employee",
    confirm: "Disable",
    pending: "Disabling…",
    done: (name) => `${name} was disabled in this business and signed out of it.`,
  },
  remove: {
    title: "Remove from business",
    confirm: "Remove",
    pending: "Removing…",
    done: (name) => `${name} was removed from the business.`,
  },
  enable: { title: "Enable employee", confirm: "Enable", pending: "Enabling…", done: (name) => `${name} can sign in again.` },
  "sign-out": {
    title: "Sign out of this business",
    confirm: "Sign them out",
    pending: "Signing out…",
    done: (name) => `${name} was signed out of this business on every device.`,
  },
};

/**
 * Confirms the actions that change whether someone can use the POS right now.
 * Shows who it is (name, email, last sign-in) so two people with the same
 * name can't be mixed up. Cancel has focus for the destructive ones, so a
 * stray Enter can't lock someone out. Disable and Enable change the row at
 * once and put it back if the request fails.
 */
export function EmployeeAccessDialog({
  target,
  onOpenChange,
}: {
  target: { employee: Employee; action: AccessAction } | null;
  onOpenChange: (open: boolean) => void;
}) {
  const setEnabled = useSetEmployeeEnabled();
  const signOut = useSignOutEmployee();
  const remove = useRemoveEmployee();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const pending = setEnabled.isPending || signOut.isPending || remove.isPending;
  const copy = target ? COPY[target.action] : null;
  const destructive = target?.action !== "enable";

  function confirm() {
    if (!target || !copy) return;
    const { employee, action } = target;
    const name = displayName(employee);
    const onError = (error: unknown) =>
      toast.error(error instanceof ApiError ? error.message : `Couldn't ${action === "sign-out" ? "sign out" : action} ${name}.`);

    if (action === "sign-out" || action === "remove") {
      (action === "remove" ? remove : signOut).mutate(employee.id, {
        onSuccess: () => {
          toast.success(copy.done(name));
          onOpenChange(false);
        },
        onError,
      });
      return;
    }
    // The row updates straight away; close now and report how it went.
    setEnabled.mutate(
      { id: employee.id, enabled: action === "enable", previous: employee },
      { onSuccess: () => toast.success(copy.done(name)), onError },
    );
    onOpenChange(false);
  }

  const employee = target?.employee;
  const name = <strong>{employee ? displayName(employee) : ""}</strong>;

  return (
    <Dialog open={!!target} onOpenChange={onOpenChange}>
      <DialogContent initialFocus={destructive ? cancelRef : confirmRef}>
        <DialogHeader>
          <DialogTitle>{copy?.title}</DialogTitle>
          <DialogDescription>
            {target?.action === "disable" && (
              <>
                {name} is signed out of this business immediately and can&apos;t work in it until you enable them
                again. Their sales and history stay intact, and other businesses they work in aren&apos;t affected.
              </>
            )}
            {target?.action === "enable" && <>Let {name} work in this business again.</>}
            {target?.action === "remove" && (
              <>
                {name} leaves this business and is signed out of it. Their past sales keep their name, they show up under
                Former members, and you can invite them again later.
              </>
            )}
            {target?.action === "sign-out" && (
              <>
                Ends {name}&apos;s sessions in this business on every register and browser. They can sign straight back
                in. Use it if they left a register signed in.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {employee && (
            <div className="flex items-center gap-3 rounded-2xl border p-3">
              <PersonAvatar name={employee.name} email={employee.email} seed={employee.id} />
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{displayName(employee)}</span>
                <span className="truncate text-xs text-muted-foreground">{employee.email}</span>
                <span className="text-xs text-muted-foreground">
                  {employee.lastLoginAt ? `Last signed in ${fullDate(employee.lastLoginAt)}` : "Never signed in"}
                </span>
              </div>
            </div>
          )}
        </DialogBody>

        <DialogFooter>
          <Button ref={cancelRef} type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            ref={confirmRef}
            type="button"
            variant={destructive ? "destructive" : "default"}
            onClick={confirm}
            disabled={pending}
          >
            {pending && <Spinner data-icon="inline-start" />}
            {pending ? copy?.pending : copy?.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
