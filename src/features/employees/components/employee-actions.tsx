"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, CircleCheck, LogOut, MailPlus, MoreHorizontal, Pencil, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useMe } from "@/features/auth/hooks/use-me";
import { ApiError } from "@/lib/api/client";
import { useResendInvite } from "../hooks/use-employee-mutations";
import { displayName } from "../lib/format";
import { EditEmployeeDialog } from "./edit-employee-dialog";
import { EmployeeAccessDialog, type AccessAction } from "./employee-access-dialog";
import type { Employee } from "../types";

export type ResendState = "idle" | "sending" | "sent";

export type EmployeeActions = {
  meId: string | undefined;
  edit: (employee: Employee) => void;
  access: (employee: Employee, action: AccessAction) => void;
  resend: (employee: Employee) => void;
  resendState: (employee: Employee) => ResendState;
};

export const SELF_DISABLE_REASON = "You can't disable your own account.";

/**
 * Everything you can do to an employee, in one place, for both the list's
 * menus and the detail sheet: the handlers, plus the Edit and confirm
 * dialogs they open (render `dialogs` once).
 */
export function useEmployeeActions() {
  const { data: me } = useMe();
  const resendInvite = useResendInvite();
  const [editing, setEditing] = useState<Employee | null>(null);
  const [access, setAccess] = useState<{ employee: Employee; action: AccessAction } | null>(null);

  function resend(employee: Employee) {
    if (resendInvite.sending(employee.id) || resendInvite.coolingDown(employee.id)) return;
    const sent = resendInvite.mutateAsync(employee.id).then((result) => {
      if (!result.inviteSent) throw new Error("not-sent");
      return result;
    });
    toast.promise(sent, {
      loading: `Sending an invite to ${employee.email}…`,
      success: `Invite sent again to ${employee.email}.`,
      error: (error) =>
        error instanceof Error && error.message === "not-sent"
          ? "The invite email didn't send. Check the mail settings and try again."
          : error instanceof ApiError
            ? error.message
            : "Couldn't resend the invite.",
    });
  }

  const actions: EmployeeActions = {
    meId: me?.id,
    edit: setEditing,
    access: (employee, action) => setAccess({ employee, action }),
    resend,
    resendState: (employee) =>
      resendInvite.sending(employee.id) ? "sending" : resendInvite.coolingDown(employee.id) ? "sent" : "idle",
  };

  const dialogs = (
    <>
      <EditEmployeeDialog
        key={editing?.id ?? "none"}
        employee={editing}
        isSelf={!!editing && editing.id === me?.id}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <EmployeeAccessDialog target={access} onOpenChange={(open) => !open && setAccess(null)} />
    </>
  );

  return { actions, dialogs };
}

/** The `⋯` menu on a row or card. */
export function EmployeeRowMenu({ employee, actions }: { employee: Employee; actions: EmployeeActions }) {
  const isSelf = employee.id === actions.meId;
  const resendState = actions.resendState(employee);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${displayName(employee)}`}
            className="text-muted-foreground"
          />
        }
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => actions.edit(employee)}>
          <Pencil />
          Edit
        </DropdownMenuItem>
        {employee.status === "INVITED" && (
          <DropdownMenuItem
            disabled={resendState !== "idle"}
            closeOnClick={false}
            onClick={() => actions.resend(employee)}
          >
            {resendState === "sending" ? <Spinner /> : resendState === "sent" ? <Check /> : <MailPlus />}
            {resendState === "sending" ? "Sending invite…" : resendState === "sent" ? "Invite sent just now" : "Resend invite"}
          </DropdownMenuItem>
        )}
        {employee.status === "ACTIVE" && (
          <DropdownMenuItem onClick={() => actions.access(employee, "sign-out")}>
            <LogOut />
            Sign out everywhere
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {employee.status === "DISABLED" ? (
          <DropdownMenuItem onClick={() => actions.access(employee, "enable")}>
            <CircleCheck />
            Enable
          </DropdownMenuItem>
        ) : isSelf ? (
          // The API refuses it too; say why instead of leaving a gap.
          <DropdownMenuItem disabled className="flex-col items-start gap-0.5">
            <span className="flex items-center gap-2">
              <UserX />
              Disable
            </span>
            <span className="pl-6 text-xs text-muted-foreground">{SELF_DISABLE_REASON}</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem variant="destructive" onClick={() => actions.access(employee, "disable")}>
            <UserX />
            Disable
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
