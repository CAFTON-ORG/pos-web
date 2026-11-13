import { apiClient } from "@/lib/api/client";
import { toQuery, type ListResult } from "@/lib/api/query";
import type { ListLocationsParams, LocationInput, StockLocation } from "../types";

const BASE = "/api/locations";

/** Everyone signed in can list where they work; every change is admin-only (checked by pos-api). */
export const locationsService = {
  list: (accessToken: string, params: ListLocationsParams) =>
    apiClient.get<ListResult<StockLocation>>(`${BASE}${toQuery(params)}`, { accessToken }),
  get: (accessToken: string, id: string) => apiClient.get<StockLocation>(`${BASE}/${id}`, { accessToken }),
  create: (accessToken: string, input: LocationInput) => apiClient.post<StockLocation>(BASE, input, { accessToken }),
  update: (accessToken: string, id: string, input: Partial<LocationInput>) =>
    apiClient.patch<StockLocation>(`${BASE}/${id}`, input, { accessToken }),
  /** Refused while it's the default or anything is in stock there; the message says why. */
  archive: (accessToken: string, id: string) =>
    apiClient.post<StockLocation>(`${BASE}/${id}/archive`, undefined, { accessToken }),
  restore: (accessToken: string, id: string) =>
    apiClient.post<StockLocation>(`${BASE}/${id}/restore`, undefined, { accessToken }),
  /** Where sales and stock changes go when none is chosen. Has to be an active store. */
  makeDefault: (accessToken: string, id: string) =>
    apiClient.post<StockLocation>(`${BASE}/${id}/default`, undefined, { accessToken }),
};
