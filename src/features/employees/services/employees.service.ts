import { apiClient } from "@/lib/api/client";
import type { Role, UserStatus } from "@/features/auth/types";
import type {
  Employee,
  EmployeeListResult,
  InviteEmployeeInput,
  InviteEmployeeResult,
  UpdateEmployeeInput,
} from "../types";

const BASE = "/api/admin/employees";

export type ListEmployeesParams = { page?: number; search?: string; role?: Role; status?: UserStatus };

function toQuery({ page, search, role, status }: ListEmployeesParams): string {
  const qs = new URLSearchParams();
  if (page && page > 1) qs.set("page", String(page));
  if (search) qs.set("search", search);
  if (role) qs.set("role", role);
  if (status) qs.set("status", status);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const employeesService = {
  list: (accessToken: string, params: ListEmployeesParams = {}) =>
    apiClient.get<EmployeeListResult>(`${BASE}${toQuery(params)}`, { accessToken }),

  /** Creates the account as INVITED and emails a set-password link. */
  invite: (accessToken: string, input: InviteEmployeeInput) =>
    apiClient.post<InviteEmployeeResult>(BASE, input, { accessToken }),

  /** A role change signs the employee out everywhere so it takes effect at once. */
  update: (accessToken: string, id: string, input: UpdateEmployeeInput) =>
    apiClient.patch<Employee>(`${BASE}/${id}`, input, { accessToken }),

  resendInvite: (accessToken: string, id: string) =>
    apiClient.post<{ inviteSent: boolean }>(`${BASE}/${id}/resend-invite`, undefined, { accessToken }),

  /** Blocks sign-in and ends every session immediately. */
  disable: (accessToken: string, id: string) =>
    apiClient.post<Employee>(`${BASE}/${id}/disable`, undefined, { accessToken }),

  enable: (accessToken: string, id: string) =>
    apiClient.post<Employee>(`${BASE}/${id}/enable`, undefined, { accessToken }),

  signOutEverywhere: (accessToken: string, id: string) =>
    apiClient.delete<string>(`${BASE}/${id}/sessions`, { accessToken }),
};
