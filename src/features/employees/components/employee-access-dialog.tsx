"use client";

import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { useSetEmployeeEnabled, useSignOutEmployee } from "../hooks/use-employee-mutations";
import type { Employee } from "../types";

export type AccessAction = "disable" | "enable" | "sign-out";

const COPY: Record<AccessAction, { title: string; confirm: string; pending: string; done: string }> = {
  disable: {
    title: "Disable employee",
    confirm: "Disable",
    pending: "Disabling…",
    done: "Employee disabled and signed out.",
  },
  enable: { title: "Enable employee", confirm: "Enable", pending: "Enabling…", done: "Employee enabled." },
  "sign-out": {
    title: "Sign out everywhere",
    confirm: "Sign them out",
    pending: "Signing out…",
    done: "Employee signed out on every device.",
  },
};

/** Confirms the actions that change whether someone can use the POS right now. */
export function EmployeeAccessDialog({
  target,
  onOpenChange,
}: {
  target: { employee: Employee; action: AccessAction } | null;
  onOpenChange: (open: boolean) => void;
}) {
  const setEnabled = useSetEmployeeEnabled();
  const signOut = useSignOutEmployee();
  const pending = setEnabled.isPending || signOut.isPending;
  const copy = target ? COPY[target.action] : null;

  function confirm() {
    if (!target || !copy) return;
    const handlers = {
      onSuccess: () => {
        toast.success(copy.done);
        onOpenChange(false);
      },
      onError: (error: unknown) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    };

    if (target.action === "sign-out") signOut.mutate(target.employee.id, handlers);
    else setEnabled.mutate({ id: target.employee.id, enabled: target.action === "enable" }, handlers);
  }

  const name = <strong>{target?.employee.name}</strong>;

  return (
    <Dialog open={!!target} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy?.title}</DialogTitle>
          <DialogDescription>
            {target?.action === "disable" && (
              <>
                {name} is signed out immediately and can&apos;t sign in until you enable them again. Their sales and
                history stay intact.
              </>
            )}
            {target?.action === "enable" && <>Let {name} sign in to the POS again.</>}
            {target?.action === "sign-out" && (
              <>
                Ends {name}&apos;s session on every register and browser. They can sign straight back in. Use it if
                they left a register signed in.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={target?.action === "enable" ? "default" : "destructive"}
            onClick={confirm}
            disabled={pending}
          >
            {pending ? copy?.pending : copy?.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
