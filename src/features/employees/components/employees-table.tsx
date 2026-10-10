"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleCheck, LogOut, MailPlus, MoreHorizontal, Pencil, UserX } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";
import { useMe } from "@/features/auth/hooks/use-me";
import type { Role, UserStatus } from "@/features/auth/types";
import { useEmployees } from "../hooks/use-employees";
import { useResendInvite } from "../hooks/use-employee-mutations";
import { RoleBadge, StatusBadge } from "./employee-badges";
import { EditEmployeeDialog } from "./edit-employee-dialog";
import { EmployeeAccessDialog, type AccessAction } from "./employee-access-dialog";
import type { Employee } from "../types";

function formatLastSignIn(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function EmployeesTable({ search, role, status }: { search: string; role?: Role; status?: UserStatus }) {
  const debouncedSearch = useDebouncedValue(search.trim());
  const [page, setPage] = useState(1);

  // Reset to page 1 whenever the query changes (adjust-state-during-render).
  const filterKey = `${debouncedSearch}|${role ?? ""}|${status ?? ""}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const { data: me } = useMe();
  const { data, isLoading, isError, isPlaceholderData } = useEmployees({ page, search: debouncedSearch, role, status });
  const resendInvite = useResendInvite();

  const [editing, setEditing] = useState<Employee | null>(null);
  const [access, setAccess] = useState<{ employee: Employee; action: AccessAction } | null>(null);

  function handleResend(employee: Employee) {
    resendInvite.mutate(employee.id, {
      onSuccess: ({ inviteSent }) =>
        inviteSent
          ? toast.success(`Invite sent again to ${employee.email}.`)
          : toast.warning("The invite email didn't send. Check the mail settings and try again."),
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't resend the invite."),
    });
  }

  const employees = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const filtered = !!debouncedSearch || !!role || !!status;

  return (
    <div className="flex flex-col gap-4">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Couldn&apos;t load employees. Please try again.
        </div>
      ) : employees.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {filtered ? "No employees match these filters." : "No employees yet. Add your first one to get started."}
        </div>
      ) : (
        <>
          <div
            className="overflow-x-auto rounded-xl border"
            style={{ opacity: isPlaceholderData ? 0.6 : 1, transition: "opacity 150ms" }}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs text-muted-foreground">Employee</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Role</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Status</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Last sign-in</TableHead>
                  <TableHead className="w-0 text-xs text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => {
                  const isSelf = employee.id === me?.id;
                  return (
                    <TableRow key={employee.id}>
                      <TableCell className="py-3">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={employee.name} email={employee.email} seed={employee.id} />
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">
                              {employee.name}
                              {isSelf && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">{employee.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <RoleBadge role={employee.role} />
                      </TableCell>
                      <TableCell className="py-3">
                        <StatusBadge status={employee.status} />
                      </TableCell>
                      <TableCell className="py-3 text-sm text-muted-foreground tabular-nums">
                        {formatLastSignIn(employee.lastLoginAt)}
                      </TableCell>
                      <TableCell className="py-3">
                        <RowActions
                          employee={employee}
                          isSelf={isSelf}
                          onEdit={() => setEditing(employee)}
                          onResend={() => handleResend(employee)}
                          onAccess={(action) => setAccess({ employee, action })}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              {data!.total} {data!.total === 1 ? "employee" : "employees"}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1 || isPlaceholderData}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages || isPlaceholderData}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      <EditEmployeeDialog
        key={editing?.id ?? "none"}
        employee={editing}
        isSelf={editing?.id === me?.id}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <EmployeeAccessDialog target={access} onOpenChange={(open) => !open && setAccess(null)} />
    </div>
  );
}

function RowActions({
  employee,
  isSelf,
  onEdit,
  onResend,
  onAccess,
}: {
  employee: Employee;
  isSelf: boolean;
  onEdit: () => void;
  onResend: () => void;
  onAccess: (action: AccessAction) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="Employee actions" className="text-muted-foreground" />
        }
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil />
          Edit
        </DropdownMenuItem>
        {employee.status === "INVITED" && (
          <DropdownMenuItem onClick={onResend}>
            <MailPlus />
            Resend invite
          </DropdownMenuItem>
        )}
        {employee.status === "ACTIVE" && (
          <DropdownMenuItem onClick={() => onAccess("sign-out")}>
            <LogOut />
            Sign out everywhere
          </DropdownMenuItem>
        )}
        {/* You can't lock yourself out — the API refuses it too. */}
        {!isSelf && (
          <>
            <DropdownMenuSeparator />
            {employee.status === "DISABLED" ? (
              <DropdownMenuItem onClick={() => onAccess("enable")}>
                <CircleCheck />
                Enable
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem variant="destructive" onClick={() => onAccess("disable")}>
                <UserX />
                Disable
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
