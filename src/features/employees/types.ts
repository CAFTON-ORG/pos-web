import type { Permission, Role, UserStatus } from "@/features/auth/types";

/** A staff account as the admin employee screens see it (`/api/admin/employees`). */
export type Employee = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  /** What was granted, not effective: meaningless for an admin, who has everything. */
  permissions: Permission[];
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EmployeeListResult = {
  items: Employee[];
  total: number;
  page: number;
  pageSize: number;
};

/** How many accounts are in each status, for the same search and role as the list. */
export type EmployeeStatusCounts = Record<UserStatus, number>;

/** `permissions` only applies to an employee; admins have everything. */
export type InviteEmployeeInput = { email: string; name: string; role: Role; permissions?: Permission[] };
/** `permissions` is the full set and replaces what they had. */
export type UpdateEmployeeInput = { name?: string; role?: Role; permissions?: Permission[] };

export type PermissionOption = {
  value: Permission;
  label: string;
  /** For the chips in the list. */
  short: string;
  description: string;
  /** Only reachable with these too (Restock and Adjust live in the Inventory tab, which needs View stock). */
  requires?: Permission[];
};

export const PERMISSION_OPTIONS: PermissionOption[] = [
  {
    value: "INVENTORY_VIEW",
    label: "View stock",
    short: "Stock",
    description: "See the Inventory tab, stock levels and history.",
  },
  {
    value: "INVENTORY_RESTOCK",
    label: "Restock",
    short: "Restock",
    description: "Record deliveries.",
    requires: ["INVENTORY_VIEW"],
  },
  {
    value: "INVENTORY_ADJUST",
    label: "Adjust, count and waste",
    short: "Adjust",
    description: "Correct stock, record counts and spoilage.",
    requires: ["INVENTORY_VIEW"],
  },
  {
    value: "COST_VIEW",
    label: "See costs",
    short: "Costs",
    description: "See what the store pays, the value of stock and profit.",
  },
];

/** Common sets of grants, one click each in the permission picker. */
export const PERMISSION_PRESETS: { value: string; label: string; permissions: Permission[] }[] = [
  { value: "register", label: "Register only", permissions: [] },
  { value: "stock", label: "Stock helper", permissions: ["INVENTORY_VIEW", "INVENTORY_RESTOCK"] },
  {
    value: "all",
    label: "All inventory",
    permissions: ["INVENTORY_VIEW", "INVENTORY_RESTOCK", "INVENTORY_ADJUST", "COST_VIEW"],
  },
];

export const ROLE_OPTIONS: { value: Role; label: string; description: string }[] = [
  {
    value: "EMPLOYEE",
    label: "Employee",
    description: "Uses the Register and sees their own sales, plus any inventory access you give them.",
  },
  {
    value: "ADMIN",
    label: "Admin",
    description: "Can do everything, including employees, costs and store settings.",
  },
];

/** `inviteSent: false` means the account exists but the email failed — resend it. */
export type InviteEmployeeResult = { user: Employee; inviteSent: boolean };

export const STATUS_LABELS: Record<UserStatus, string> = {
  INVITED: "Invited",
  ACTIVE: "Active",
  DISABLED: "Disabled",
};
