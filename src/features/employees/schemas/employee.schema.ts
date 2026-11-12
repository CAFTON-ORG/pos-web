import { z } from "zod";
import type { Permission } from "@/features/auth/types";
import { PERMISSION_OPTIONS, type Employee } from "../types";

const name = z.string().trim().min(1, "Name is required.").max(100, "Name is too long.");
const role = z.enum(["ADMIN", "EMPLOYEE"], { error: "Choose a role." });
const permission = z.enum(PERMISSION_OPTIONS.map((o) => o.value) as [Permission, ...Permission[]]);
/** Where an employee works; none means the default location. */
const locationIds = z.array(z.string());

export const inviteEmployeeSchema = z.object({
  email: z.email("Enter a valid email address."),
  name,
  role,
  permissions: z.array(permission),
  locationIds,
});
export type InviteEmployeeFormValues = z.infer<typeof inviteEmployeeSchema>;

export const emptyInviteForm: InviteEmployeeFormValues = {
  email: "",
  name: "",
  role: "EMPLOYEE",
  permissions: [],
  locationIds: [],
};

export const editEmployeeSchema = z.object({ name, role, permissions: z.array(permission), locationIds });
export type EditEmployeeFormValues = z.infer<typeof editEmployeeSchema>;

export function employeeToForm(employee: Employee): EditEmployeeFormValues {
  return {
    name: employee.name,
    role: employee.role,
    permissions: employee.permissions,
    locationIds: employee.locations.map((l) => l.id),
  };
}

/** Same grants (or locations), in any order. */
export function samePermissions(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((p) => b.includes(p));
}
