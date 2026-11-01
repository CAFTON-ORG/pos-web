"use client";

import { useEffect, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import type { Role, UserStatus } from "@/features/auth/types";
import { EmployeesTable } from "./employees-table";
import { InviteEmployeeDialog } from "./invite-employee-dialog";

const ROLE_FILTERS = [
  { value: "ALL", label: "All roles" },
  { value: "ADMIN", label: "Admins" },
  { value: "EMPLOYEE", label: "Employees" },
] as const;

const STATUS_FILTERS = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INVITED", label: "Invited" },
  { value: "DISABLED", label: "Disabled" },
] as const;

type RoleFilter = (typeof ROLE_FILTERS)[number]["value"];
type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

/** Admin-only: everyone who can sign in to the POS. */
export function EmployeesView() {
  const { allowed } = useRequireRole("ADMIN");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleFilter>("ALL");
  // Links can open this page filtered (`?status=INVITED`, from the dashboard's
  // staff tiles) or with the invite dialog up (`?invite=1`, a quick action).
  const { get, update } = useUrlState();
  const [status, setStatus] = useState<StatusFilter>(() =>
    pick(
      get("status"),
      STATUS_FILTERS.map((f) => f.value),
      "ALL",
    ),
  );
  const [inviting, setInviting] = useState(() => get("invite") === "1");

  // Opened from a link: drop `invite` from the URL so Back or a refresh
  // doesn't open the dialog again.
  const inviteParam = get("invite");
  useEffect(() => {
    if (inviteParam) update({ invite: null });
  }, [inviteParam, update]);

  if (!allowed) return null;

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Add staff, change roles, and control who can sign in."
        action={
          <Button onClick={() => setInviting(true)}>
            <UserPlus className="size-4" /> Add employee
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            aria-label="Search employees"
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select items={ROLE_FILTERS} value={role} onValueChange={(value) => value && setRole(value as RoleFilter)}>
            <SelectTrigger aria-label="Filter by role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ROLE_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={STATUS_FILTERS}
            value={status}
            onValueChange={(value) => value && setStatus(value as StatusFilter)}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <EmployeesTable
        search={search}
        role={role === "ALL" ? undefined : (role as Role)}
        status={status === "ALL" ? undefined : (status as UserStatus)}
      />

      <InviteEmployeeDialog open={inviting} onOpenChange={setInviting} />
    </div>
  );
}
