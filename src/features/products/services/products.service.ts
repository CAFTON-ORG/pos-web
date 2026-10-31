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

export type SortDir = "asc" | "desc";

export const PRODUCT_SORTS = ["name", "price", "updated"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export type ListProductsParams = {
  page: number;
  search?: string;
  categoryId?: string;
  status: CatalogStatus;
  /** Price is each product's lowest active-variant price. Default: name, A–Z. */
  sort?: ProductSort;
  dir?: SortDir;
  /** Default: pos-api's (20). At most MAX_PAGE_SIZE. */
  pageSize?: number;
};

/** How many quick keys pos-api keeps for the Register. */
export const MAX_PINNED = 24;

export type InventoryFilter = "all" | "low" | "out";

export const INVENTORY_SORTS = ["urgency", "name", "quantity", "value"] as const;
export type InventorySort = (typeof INVENTORY_SORTS)[number];

export type ListInventoryParams = {
  page: number;
  search?: string;
  categoryId?: string;
  filter: InventoryFilter;
  /** Default: urgency (out of stock, then low, then the rest). `value` needs COST_VIEW. */
  sort?: InventorySort;
  dir?: SortDir;
  pageSize?: number;
};

/** A delivery: many restocks in one save. Unit costs are centavos, applied only with COST_VIEW. */
export type ReceiptInput = {
  reference: string | null;
  note: string | null;
  lines: { variantId: string; quantity: string; unitCost: number | null }[];
};
export type ReceiptResult = { lines: { variantId: string; quantity: string; balance: string }[] };

/** A stock count: what was counted, item by item. pos-api records only the differences. */
export type CountInput = { reason: string; lines: { variantId: string; countedQty: string }[] };
export type CountResult = {
  adjusted: number;
  lines: { variantId: string; before: string; counted: string; difference: string }[];
};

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

  get: (accessToken: string, id: string) =>
    apiClient.get<Product>(`/api/products/${encodeURIComponent(id)}`, { accessToken }),

  /** The Register's quick keys, in order. */
  listPinned: (accessToken: string) => apiClient.get<Product[]>("/api/products/pinned", { accessToken }),

  /** Replaces the quick keys with these products, in this order (admin, at most MAX_PINNED). */
  setPinned: (accessToken: string, productIds: string[]) =>
    apiClient.put<Product[]>("/api/products/pinned", { productIds }, { accessToken }),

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

  /** All lines or none: a bad line fails the whole delivery, and the error names it. */
  receive: (accessToken: string, input: ReceiptInput) =>
    apiClient.post<ReceiptResult>("/api/inventory/receipts", input, { accessToken }),

  /** Differences are worked out against what's on hand when this is saved. */
  count: (accessToken: string, input: CountInput) =>
    apiClient.post<CountResult>("/api/inventory/counts", input, { accessToken }),

  /** Below zero is refused (409) unless the store allows it or an admin sends `override`. */
  adjust: (accessToken: string, variantId: string, input: AdjustmentInput) =>
    apiClient.post<RecordedMovement>(`/api/inventory/variants/${variantId}/adjust`, input, { accessToken }),

  settings: (accessToken: string) => apiClient.get<StoreSettings>("/api/settings", { accessToken }),
};
