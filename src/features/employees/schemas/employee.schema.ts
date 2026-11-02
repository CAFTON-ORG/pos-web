import { z } from "zod";
import type { Employee } from "../types";

const name = z.string().trim().min(1, "Name is required.").max(100, "Name is too long.");
const role = z.enum(["ADMIN", "EMPLOYEE"], { error: "Choose a role." });
const permission = z.enum(["INVENTORY_VIEW", "INVENTORY_RESTOCK", "INVENTORY_ADJUST", "COST_VIEW"]);

export const inviteEmployeeSchema = z.object({
  email: z.email("Enter a valid email address."),
  name,
  role,
  permissions: z.array(permission),
});
export type InviteEmployeeFormValues = z.infer<typeof inviteEmployeeSchema>;

export const emptyInviteForm: InviteEmployeeFormValues = { email: "", name: "", role: "EMPLOYEE", permissions: [] };

export const editEmployeeSchema = z.object({ name, role, permissions: z.array(permission) });
export type EditEmployeeFormValues = z.infer<typeof editEmployeeSchema>;

export function employeeToForm(employee: Employee): EditEmployeeFormValues {
  return { name: employee.name, role: employee.role, permissions: employee.permissions };
}

/** Same grants, in any order. */
export function samePermissions(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((p) => b.includes(p));
}
