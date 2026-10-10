import type { Role, UserStatus } from "@/features/auth/types";

/** A staff account as the admin employee screens see it (`/api/admin/employees`). */
export type Employee = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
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
export type UpdateEmployeeInput = { name?: string; role?: Role };

/** `inviteSent: false` means the account exists but the email failed — resend it. */
export type InviteEmployeeResult = { user: Employee; inviteSent: boolean };

export const STATUS_LABELS: Record<UserStatus, string> = {
  INVITED: "Invited",
  ACTIVE: "Active",
  DISABLED: "Disabled",
};
