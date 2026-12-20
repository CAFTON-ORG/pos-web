import { apiClient } from "@/lib/api/client";
import type { AuthResult } from "@/features/auth/types";
import type {
  BusinessRequest,
  BusinessUpdate,
  CreateBusinessResult,
  Invitation,
  MyBusiness,
  NewBusinessInput,
} from "../types";

/**
 * Businesses (pos-api#58) and invitations (#59). Everything that changes which
 * business the session works in answers with a new session (AuthResult).
 */
export const businessesService = {
  listMine: (accessToken: string) => apiClient.get<MyBusiness[]>("/api/businesses", { accessToken }),

  create: (accessToken: string, input: NewBusinessInput) =>
    apiClient.post<CreateBusinessResult>("/api/businesses", input, { accessToken }),

  requests: (accessToken: string) => apiClient.get<BusinessRequest[]>("/api/businesses/requests", { accessToken }),

  cancelRequest: (accessToken: string, requestId: string) =>
    apiClient.delete<string>(`/api/businesses/requests/${requestId}`, { accessToken }),

  switchTo: (accessToken: string, businessId: string) =>
    apiClient.post<AuthResult>(`/api/businesses/${businessId}/switch`, undefined, { accessToken }),

  update: (accessToken: string, input: { name?: string; timezone?: string }) =>
    apiClient.patch<BusinessUpdate>("/api/businesses/current", input, { accessToken }),

  transferOwnership: (accessToken: string, membershipId: string) =>
    apiClient.post<AuthResult>("/api/businesses/current/transfer-ownership", { membershipId }, { accessToken }),

  leave: (accessToken: string) =>
    apiClient.post<AuthResult>("/api/businesses/current/leave", undefined, { accessToken }),

  remove: (accessToken: string, confirmName: string) =>
    apiClient.delete<AuthResult>("/api/businesses/current", { accessToken }, { confirmName }),

  invitations: (accessToken: string) => apiClient.get<Invitation[]>("/api/me/invitations", { accessToken }),

  acceptInvitation: (accessToken: string, membershipId: string) =>
    apiClient.post<AuthResult>(`/api/me/invitations/${membershipId}/accept`, undefined, { accessToken }),

  declineInvitation: (accessToken: string, membershipId: string) =>
    apiClient.post<string>(`/api/me/invitations/${membershipId}/decline`, undefined, { accessToken }),
};
