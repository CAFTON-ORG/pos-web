import { apiClient } from "@/lib/api/client";
import type {
  AdjustmentInput,
  CatalogStatus,
  Category,
  InventoryRow,
  InventorySummary,
  Paginated,
  Product,
  ProductInput,
  RestockInput,
  StockMovement,
  StoreSettings,
  Unit,
} from "../types";

/**
 * pos-api's catalog and inventory endpoints. The API works out what the
 * caller may see and do from the access token: cost is left out of responses
 * without COST_VIEW, and writes it doesn't allow come back as 403.
 */

export type ListProductsParams = {
  page: number;
  search?: string;
  categoryId?: string;
  status: CatalogStatus;
};

export type InventoryFilter = "all" | "low" | "out";
export type ListInventoryParams = { page: number; search?: string; categoryId?: string; filter: InventoryFilter };

export type ListCategoriesParams = { status?: CatalogStatus; search?: string; page?: number; pageSize?: number };

/** pos-api's largest page. Pickers load one page this size: plenty of categories for a store. */
export const MAX_PAGE_SIZE = 100;

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || (key === "page" && value === 1)) continue;
    qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** The written movement, as pos-api returns it after a restock or adjustment. */
type RecordedMovement = Pick<StockMovement, "id" | "type" | "quantity" | "balance" | "createdAt">;

export const productsService = {
  listUnits: (accessToken: string) => apiClient.get<Unit[]>("/api/units", { accessToken }),

  /** One page, by name. Active only unless `status` says otherwise. */
  listCategories: (accessToken: string, { status, ...params }: ListCategoriesParams = {}) =>
    apiClient.get<Paginated<Category>>(
      `/api/categories${toQuery({ ...params, status: status === "ARCHIVED" ? status : undefined })}`,
      { accessToken },
    ),

  createCategory: (accessToken: string, name: string) =>
    apiClient.post<Category>("/api/categories", { name }, { accessToken }),

  /** Archiving is refused (409) while active products are still in the category. */
  updateCategory: (accessToken: string, id: string, input: { name?: string; status?: CatalogStatus }) =>
    apiClient.patch<Category>(`/api/categories/${id}`, input, { accessToken }),

  list: (accessToken: string, params: ListProductsParams) =>
    apiClient.get<Paginated<Product>>(`/api/products${toQuery(params)}`, { accessToken }),

  create: (accessToken: string, input: ProductInput) => apiClient.post<Product>("/api/products", input, { accessToken }),

  /** Sends the full variant list: ones left out are archived by the API. */
  update: (accessToken: string, id: string, input: ProductInput) =>
    apiClient.put<Product>(`/api/products/${id}`, input, { accessToken }),

  setStatus: (accessToken: string, id: string, status: CatalogStatus) =>
    apiClient.post<Product>(`/api/products/${id}/${status === "ARCHIVED" ? "archive" : "restore"}`, undefined, {
      accessToken,
    }),

  inventorySummary: (accessToken: string) =>
    apiClient.get<InventorySummary>("/api/inventory/summary", { accessToken }),

  inventory: (accessToken: string, params: ListInventoryParams) =>
    apiClient.get<Paginated<InventoryRow>>(`/api/inventory${toQuery(params)}`, { accessToken }),

  /** One page of an item's stock history, newest first. */
  movements: (accessToken: string, variantId: string, page: number, pageSize: number) =>
    apiClient.get<Paginated<StockMovement>>(
      `/api/inventory/variants/${variantId}/movements${toQuery({ page, pageSize })}`,
      { accessToken },
    ),

  restock: (accessToken: string, variantId: string, input: RestockInput) =>
    apiClient.post<RecordedMovement>(`/api/inventory/variants/${variantId}/restock`, input, { accessToken }),

  /** Below zero is refused (409) unless the store allows it or an admin sends `override`. */
  adjust: (accessToken: string, variantId: string, input: AdjustmentInput) =>
    apiClient.post<RecordedMovement>(`/api/inventory/variants/${variantId}/adjust`, input, { accessToken }),

  settings: (accessToken: string) => apiClient.get<StoreSettings>("/api/settings", { accessToken }),
};
