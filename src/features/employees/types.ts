import type { MembershipRole, Permission, Role, UserStatus } from "@/features/auth/types";

/**
 * A member of the business as the admin employee screens see it
 * (`/api/admin/employees`). `id` is their account's; `role` is for access
 * (the owner is ADMIN), `membershipRole` their actual role here; `status`
 * is theirs in this business only.
 */
export type Employee = {
  id: string;
  membershipId: string;
  email: string;
  name: string;
  role: Role;
  membershipRole: MembershipRole;
  status: UserStatus;
  /** What was granted, not effective: meaningless for an admin, who has everything. */
  permissions: Permission[];
  /** Where an employee works. Empty: the default location only. Always empty for admins (they work everywhere). */
  locations: { id: string; name: string }[];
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

/** `permissions` and `locationIds` only apply to an employee; admins have everything, everywhere. */
export type InviteEmployeeInput = {
  email: string;
  name: string;
  role: Role;
  permissions?: Permission[];
  locationIds?: string[];
};
/** `permissions` and `locationIds` are full sets and replace what they had. */
export type UpdateEmployeeInput = { name?: string; role?: Role; permissions?: Permission[]; locationIds?: string[] };

/** The module a grant belongs to, for grouping them in the picker. */
export type PermissionGroup = "Inventory" | "Purchasing" | "Customers" | "Reports & costs";
export const PERMISSION_GROUPS: PermissionGroup[] = ["Inventory", "Purchasing", "Customers", "Reports & costs"];

export type PermissionOption = {
  value: Permission;
  group: PermissionGroup;
  label: string;
  /** For the chips in the list. */
  short: string;
  description: string;
  /** Only usable with these too. pos-api refuses to save a grant without them (PERMISSION_REQUIRES). */
  requires?: Permission[];
};

export const PERMISSION_OPTIONS: PermissionOption[] = [
  {
    value: "INVENTORY_VIEW",
    group: "Inventory",
    label: "View stock",
    short: "Stock",
    description: "See stock levels and history.",
  },
  {
    value: "INVENTORY_RESTOCK",
    group: "Inventory",
    label: "Restock",
    short: "Restock",
    description: "Record deliveries.",
    requires: ["INVENTORY_VIEW"],
  },
  {
    value: "INVENTORY_ADJUST",
    group: "Inventory",
    label: "Adjust, count and waste",
    short: "Adjust",
    description: "Correct stock, record counts and spoilage.",
    requires: ["INVENTORY_VIEW"],
  },
  {
    value: "INVENTORY_TRANSFER",
    group: "Inventory",
    label: "Transfer stock",
    short: "Transfer",
    description: "Move stock between stores and warehouses.",
    requires: ["INVENTORY_VIEW"],
  },
  {
    value: "PURCHASING_VIEW",
    group: "Purchasing",
    label: "View purchasing",
    short: "Purchasing",
    description: "See suppliers, purchase orders and deliveries.",
  },
  {
    value: "PURCHASING_MANAGE",
    group: "Purchasing",
    label: "Manage purchasing",
    short: "Buy",
    description: "Add suppliers, place orders and receive deliveries.",
    requires: ["PURCHASING_VIEW"],
  },
  {
    value: "SUPPLIER_PAYMENTS",
    group: "Purchasing",
    label: "Supplier invoices and payments",
    short: "Payables",
    description: "Record what the store owes suppliers and pays them.",
    requires: ["PURCHASING_VIEW", "COST_VIEW"],
  },
  {
    value: "CUSTOMERS_MANAGE",
    group: "Customers",
    label: "Manage customers",
    short: "Customers",
    description: "Edit and archive customers, and see what they spend. Anyone can add one at the Register.",
  },
  {
    value: "REPORTS_VIEW",
    group: "Reports & costs",
    label: "View reports",
    short: "Reports",
    description: "Open the sales, purchasing, inventory and business reports.",
  },
  {
    value: "COST_VIEW",
    group: "Reports & costs",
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
    value: "inventory",
    label: "All inventory",
    permissions: ["INVENTORY_VIEW", "INVENTORY_RESTOCK", "INVENTORY_ADJUST", "INVENTORY_TRANSFER", "COST_VIEW"],
  },
  {
    value: "buyer",
    label: "Buyer",
    permissions: ["INVENTORY_VIEW", "INVENTORY_RESTOCK", "PURCHASING_VIEW", "PURCHASING_MANAGE", "COST_VIEW"],
  },
  {
    value: "manager",
    label: "Store manager",
    permissions: [
      "INVENTORY_VIEW",
      "INVENTORY_RESTOCK",
      "INVENTORY_ADJUST",
      "INVENTORY_TRANSFER",
      "PURCHASING_VIEW",
      "PURCHASING_MANAGE",
      "SUPPLIER_PAYMENTS",
      "CUSTOMERS_MANAGE",
      "REPORTS_VIEW",
      "COST_VIEW",
    ],
  },
];

export const ROLE_OPTIONS: { value: Role; label: string; description: string }[] = [
  {
    value: "EMPLOYEE",
    label: "Employee",
    description: "Uses the Register and sees their own sales, plus any access you give them.",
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
  REMOVED: "Former member",
};
