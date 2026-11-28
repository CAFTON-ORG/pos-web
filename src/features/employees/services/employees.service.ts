import { apiClient } from "@/lib/api/client";
import type { Role, UserStatus } from "@/features/auth/types";
import type {
  Employee,
  EmployeeListResult,
  EmployeeStatusCounts,
  InviteEmployeeInput,
  InviteEmployeeResult,
  UpdateEmployeeInput,
} from "../types";

const BASE = "/api/admin/employees";

export type EmployeeSortField = "created" | "name" | "lastLogin";

export type ListEmployeesParams = {
  page?: number;
  /** Up to 100; the API's default otherwise. */
  pageSize?: number;
  search?: string;
  role?: Role;
  status?: UserStatus;
  /** The API's default is newest first. */
  sort?: EmployeeSortField;
  dir?: "asc" | "desc";
};

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    if (key === "page" && value === 1) continue;
    qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const employeesService = {
  list: (accessToken: string, params: ListEmployeesParams = {}) =>
    apiClient.get<EmployeeListResult>(`${BASE}${toQuery(params)}`, { accessToken }),

  /** `{ INVITED, ACTIVE, DISABLED, REMOVED }` for the same search and role as the list. */
  counts: (accessToken: string, params: { search?: string; role?: Role } = {}) =>
    apiClient.get<EmployeeStatusCounts>(`${BASE}/counts${toQuery(params)}`, { accessToken }),

  get: (accessToken: string, id: string) => apiClient.get<Employee>(`${BASE}/${id}`, { accessToken }),

  /**
   * Invites someone to this business. A new email gets an account and a
   * set-password link; an existing account gets a "join" email and accepts
   * from its invitations. Someone who left can be invited again.
   */
  invite: (accessToken: string, input: InviteEmployeeInput) =>
    apiClient.post<InviteEmployeeResult>(BASE, input, { accessToken }),

  /** A role or access change signs them out of this business so it takes effect at once. */
  update: (accessToken: string, id: string, input: UpdateEmployeeInput) =>
    apiClient.patch<Employee>(`${BASE}/${id}`, input, { accessToken }),

  resendInvite: (accessToken: string, id: string) =>
    apiClient.post<{ inviteSent: boolean }>(`${BASE}/${id}/resend-invite`, undefined, { accessToken }),

  /** Blocks them in this business only, and ends their sessions here at once. Their other businesses are untouched. */
  disable: (accessToken: string, id: string) =>
    apiClient.post<Employee>(`${BASE}/${id}/disable`, undefined, { accessToken }),

  enable: (accessToken: string, id: string) =>
    apiClient.post<Employee>(`${BASE}/${id}/enable`, undefined, { accessToken }),

  /** Ends their sessions in this business. */
  signOutEverywhere: (accessToken: string, id: string) =>
    apiClient.delete<string>(`${BASE}/${id}/sessions`, { accessToken }),

  /** Takes them out of the business: listed as a former member, and can be invited again. */
  remove: (accessToken: string, id: string) => apiClient.delete<Employee>(`${BASE}/${id}`, { accessToken }),
};
