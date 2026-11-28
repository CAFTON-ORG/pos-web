import type { Role, UserStatus } from "@/features/auth/types";
import type { EmployeeSortField } from "../services/employees.service";

export const ROLE_FILTERS: { value: Role; label: string }[] = [
  { value: "ADMIN", label: "Admins" },
  { value: "EMPLOYEE", label: "Employees" },
];

export const STATUS_FILTERS: { value: UserStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INVITED", label: "Invited" },
  { value: "DISABLED", label: "Disabled" },
  // Left or removed: hidden from the list unless asked for.
  { value: "REMOVED", label: "Former members" },
];

export const SORTS: { value: string; label: string; sort: EmployeeSortField; dir: "asc" | "desc" }[] = [
  { value: "newest", label: "Newest first", sort: "created", dir: "desc" },
  { value: "oldest", label: "Oldest first", sort: "created", dir: "asc" },
  { value: "name", label: "Name A–Z", sort: "name", dir: "asc" },
  { value: "name-desc", label: "Name Z–A", sort: "name", dir: "desc" },
  { value: "active", label: "Recently signed in", sort: "lastLogin", dir: "desc" },
];

export const DEFAULT_SORT = "newest";
export const PAGE_SIZES = [20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

export type EmployeeFilters = { role: Role | null; status: UserStatus | null; sort: string };
