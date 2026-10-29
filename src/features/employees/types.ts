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

export type InviteEmployeeInput = { email: string; name: string; role: Role };
/** `permissions` is the full set and replaces what they had. */
export type UpdateEmployeeInput = { name?: string; role?: Role; permissions?: Permission[] };

export const PERMISSION_OPTIONS: { value: Permission; label: string; description: string }[] = [
  { value: "INVENTORY_VIEW", label: "View stock", description: "See the Inventory tab, stock levels and history." },
  { value: "INVENTORY_RESTOCK", label: "Restock", description: "Record deliveries." },
  { value: "INVENTORY_ADJUST", label: "Adjust, count and waste", description: "Correct stock, record counts and spoilage." },
  { value: "COST_VIEW", label: "See costs", description: "See what the store pays and the value of stock." },
];

/** `inviteSent: false` means the account exists but the email failed — resend it. */
export type InviteEmployeeResult = { user: Employee; inviteSent: boolean };

export const STATUS_LABELS: Record<UserStatus, string> = {
  INVITED: "Invited",
  ACTIVE: "Active",
  DISABLED: "Disabled",
};
