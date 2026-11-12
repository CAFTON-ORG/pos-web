import { apiClient } from "@/lib/api/client";
import { toQuery, type ListResult } from "@/lib/api/query";
import type { Customer, CustomerInput, ListCustomersParams } from "../types";

const BASE = "/api/customers";

/**
 * Anyone signed in can look customers up and quick-add one (name and phone);
 * editing and archiving need CUSTOMERS_MANAGE (checked by pos-api).
 */
export const customersService = {
  list: (accessToken: string, params: ListCustomersParams) =>
    apiClient.get<ListResult<Customer>>(`${BASE}${toQuery(params)}`, { accessToken }),
  get: (accessToken: string, id: string) => apiClient.get<Customer>(`${BASE}/${id}`, { accessToken }),
  create: (accessToken: string, input: CustomerInput) => apiClient.post<Customer>(BASE, input, { accessToken }),
  update: (accessToken: string, id: string, input: Partial<CustomerInput>) =>
    apiClient.patch<Customer>(`${BASE}/${id}`, input, { accessToken }),
  archive: (accessToken: string, id: string) =>
    apiClient.post<Customer>(`${BASE}/${id}/archive`, undefined, { accessToken }),
  restore: (accessToken: string, id: string) =>
    apiClient.post<Customer>(`${BASE}/${id}/restore`, undefined, { accessToken }),
};
