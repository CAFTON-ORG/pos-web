import { apiClient } from "@/lib/api/client";
import { toQuery, type ListResult } from "@/lib/api/query";
import type { ListSuppliersParams, Supplier, SupplierInput } from "../types";

const BASE = "/api/suppliers";

/** Reading needs PURCHASING_VIEW; every change needs PURCHASING_MANAGE (checked by pos-api). */
export const suppliersService = {
  list: (accessToken: string, params: ListSuppliersParams) =>
    apiClient.get<ListResult<Supplier>>(`${BASE}${toQuery(params)}`, { accessToken }),
  get: (accessToken: string, id: string) => apiClient.get<Supplier>(`${BASE}/${id}`, { accessToken }),
  create: (accessToken: string, input: SupplierInput) => apiClient.post<Supplier>(BASE, input, { accessToken }),
  update: (accessToken: string, id: string, input: Partial<SupplierInput>) =>
    apiClient.patch<Supplier>(`${BASE}/${id}`, input, { accessToken }),
  archive: (accessToken: string, id: string) =>
    apiClient.post<Supplier>(`${BASE}/${id}/archive`, undefined, { accessToken }),
  restore: (accessToken: string, id: string) =>
    apiClient.post<Supplier>(`${BASE}/${id}/restore`, undefined, { accessToken }),
};
