import { ApiError } from "@/lib/api/client";
import {
  buildSampleCatalog,
  MAIN_STORE,
  SAMPLE_CATEGORIES,
  SAMPLE_UNITS,
  type StoredMovement,
  type StoredVariant,
} from "../data/catalog-sample";
import { fromMilli, stockValue, toMilli } from "../lib/quantity";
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
  Unit,
} from "../types";

/**
 * Mock of the pos-api catalog and inventory endpoints, held in memory. It
 * enforces the same rules the API will (last active variant, non-negative
 * stock, precision per unit) so the screens can be built against real
 * behavior. Changes last until the page reloads.
 *
 * To go live, replace each body with the matching `apiClient` call; the hooks
 * and components above stay as they are. `viewer` stands in for what the
 * access token will carry (role and permissions).
 */

export type Viewer = { name: string; isAdmin: boolean; canViewCost: boolean };

export type ListProductsParams = {
  page: number;
  search?: string;
  categoryId?: string;
  status: CatalogStatus;
};

export type InventoryFilter = "all" | "low" | "out";
export type ListInventoryParams = { page: number; search?: string; categoryId?: string; filter: InventoryFilter };

const PAGE_SIZE = 10;
const LATENCY_MS = 250;

const store = buildSampleCatalog();
let nextId = 1;

const wait = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
const newId = (prefix: string) => `${prefix}_new_${nextId++}`;
const unitById = (id: string): Unit => SAMPLE_UNITS.find((u) => u.id === id)!;
const categoryName = (id: string | null) => SAMPLE_CATEGORIES.find((c) => c.id === id)?.name ?? null;

function matches(text: string | null | undefined, search: string) {
  return !!text && text.toLowerCase().includes(search.toLowerCase());
}

function paginate<T>(items: T[], page: number): Paginated<T> {
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: items.length, page, pageSize: PAGE_SIZE };
}

function isLow(v: StoredVariant) {
  return v.quantityMilli !== null && v.lowMilli !== null && v.quantityMilli > 0 && v.quantityMilli <= v.lowMilli;
}

function isOut(v: StoredVariant) {
  return v.quantityMilli !== null && v.quantityMilli <= 0;
}

function toProduct(id: string, viewer: Viewer): Product {
  const p = store.products.find((product) => product.id === id)!;
  const variants = store.variants
    .filter((v) => v.productId === id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((v) => {
      const unit = unitById(v.unitId);
      return {
        id: v.id,
        name: v.name,
        unit,
        sku: v.sku,
        barcode: v.barcode,
        price: v.price,
        ...(viewer.canViewCost && { cost: v.cost }),
        trackStock: v.trackStock,
        status: v.status,
        stock:
          v.quantityMilli === null
            ? null
            : {
                quantity: fromMilli(v.quantityMilli, unit.precision),
                lowStockThreshold: v.lowMilli === null ? null : fromMilli(v.lowMilli, unit.precision),
              },
      };
    });

  return {
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    category: p.categoryId ? { id: p.categoryId, name: categoryName(p.categoryId)! } : null,
    imageUrl: p.imageUrl,
    variants,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function assertUniqueCodes(variants: ProductInput["variants"], productId?: string) {
  const others = store.variants.filter((v) => v.productId !== productId);
  const seen = new Set<string>();
  for (const v of variants) {
    for (const [label, code] of [
      ["SKU", v.sku],
      ["Barcode", v.barcode],
    ] as const) {
      if (!code) continue;
      const key = `${label}:${code.toLowerCase()}`;
      const taken = others.some((o) => (label === "SKU" ? o.sku : o.barcode)?.toLowerCase() === code.toLowerCase());
      if (taken || seen.has(key)) throw new ApiError(409, `${label} ${code} is already used by another item.`);
      seen.add(key);
    }
  }
}

function recordMovement(
  variant: StoredVariant,
  movement: Omit<StoredMovement, "id" | "variantId" | "balanceMilli" | "createdAt">,
) {
  const balanceMilli = (variant.quantityMilli ?? 0) + movement.deltaMilli;
  variant.quantityMilli = balanceMilli;
  store.movements.push({
    ...movement,
    id: newId("mov"),
    variantId: variant.id,
    balanceMilli,
    createdAt: new Date().toISOString(),
  });
}

function trackedVariant(id: string) {
  const variant = store.variants.find((v) => v.id === id);
  if (!variant) throw new ApiError(404, "Item not found.");
  if (!variant.trackStock) throw new ApiError(400, "Stock isn't tracked for this item.");
  return variant;
}

export const productsService = {
  listUnits: async (): Promise<Unit[]> => {
    await wait();
    return SAMPLE_UNITS;
  },

  listCategories: async (): Promise<Category[]> => {
    await wait();
    return SAMPLE_CATEGORIES.map((c) => ({
      ...c,
      productCount: store.products.filter((p) => p.categoryId === c.id && p.status === "ACTIVE").length,
    }));
  },

  list: async (viewer: Viewer, { page, search, categoryId, status }: ListProductsParams): Promise<Paginated<Product>> => {
    await wait();
    const ids = store.products
      .filter((p) => p.status === status)
      .filter((p) => !categoryId || p.categoryId === categoryId)
      .filter((p) => {
        if (!search) return true;
        const variants = store.variants.filter((v) => v.productId === p.id);
        return matches(p.name, search) || variants.some((v) => matches(v.sku, search) || matches(v.barcode, search));
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => p.id);
    const result = paginate(ids, page);
    return { ...result, items: result.items.map((id) => toProduct(id, viewer)) };
  },

  create: async (viewer: Viewer, input: ProductInput): Promise<Product> => {
    await wait();
    if (!viewer.isAdmin) throw new ApiError(403, "Only admins can add products.");
    assertUniqueCodes(input.variants);

    const now = new Date().toISOString();
    const productId = newId("prd");
    store.products.push({
      id: productId,
      name: input.name,
      description: input.description,
      categoryId: input.categoryId,
      imageUrl: input.imageUrl,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    });

    input.variants.forEach((v, index) => {
      const variant: StoredVariant = {
        id: newId("var"),
        productId,
        name: v.name,
        unitId: v.unitId,
        sku: v.sku,
        barcode: v.barcode,
        price: v.price,
        cost: v.cost,
        trackStock: v.trackStock,
        status: "ACTIVE",
        sortOrder: index,
        quantityMilli: v.trackStock ? 0 : null,
        lowMilli: v.trackStock && v.lowStockThreshold ? toMilli(v.lowStockThreshold) : null,
      };
      store.variants.push(variant);
      if (v.trackStock && v.initialStock && toMilli(v.initialStock) > 0) {
        recordMovement(variant, {
          type: "INITIAL",
          deltaMilli: toMilli(v.initialStock),
          unitCost: v.cost,
          reason: "Opening stock",
          createdBy: viewer.name,
          approvedBy: null,
        });
      }
    });

    return toProduct(productId, viewer);
  },

  update: async (viewer: Viewer, id: string, input: ProductInput): Promise<Product> => {
    await wait();
    if (!viewer.isAdmin) throw new ApiError(403, "Only admins can edit products.");
    const product = store.products.find((p) => p.id === id);
    if (!product) throw new ApiError(404, "Product not found.");
    assertUniqueCodes(input.variants, id);

    Object.assign(product, {
      name: input.name,
      description: input.description,
      categoryId: input.categoryId,
      imageUrl: input.imageUrl,
      updatedAt: new Date().toISOString(),
    });

    // Variants left out of the form are archived, never deleted: stock history points at them.
    const keep = new Set(input.variants.map((v) => v.id).filter(Boolean));
    for (const v of store.variants.filter((v) => v.productId === id)) {
      if (!keep.has(v.id)) v.status = "ARCHIVED";
    }

    input.variants.forEach((v, index) => {
      const existing = v.id ? store.variants.find((s) => s.id === v.id) : undefined;
      const lowMilli = v.trackStock && v.lowStockThreshold ? toMilli(v.lowStockThreshold) : null;
      if (existing) {
        const startsTracking = v.trackStock && !existing.trackStock;
        Object.assign(existing, {
          name: v.name,
          unitId: v.unitId,
          sku: v.sku,
          barcode: v.barcode,
          price: v.price,
          ...(viewer.canViewCost && { cost: v.cost }),
          trackStock: v.trackStock,
          sortOrder: index,
          lowMilli,
          quantityMilli: v.trackStock ? (startsTracking ? 0 : existing.quantityMilli) : null,
        });
        return;
      }
      store.variants.push({
        id: newId("var"),
        productId: id,
        name: v.name,
        unitId: v.unitId,
        sku: v.sku,
        barcode: v.barcode,
        price: v.price,
        cost: v.cost,
        trackStock: v.trackStock,
        status: "ACTIVE",
        sortOrder: index,
        quantityMilli: v.trackStock ? 0 : null,
        lowMilli,
      });
    });

    return toProduct(id, viewer);
  },

  setStatus: async (viewer: Viewer, id: string, status: CatalogStatus): Promise<Product> => {
    await wait();
    if (!viewer.isAdmin) throw new ApiError(403, "Only admins can archive products.");
    const product = store.products.find((p) => p.id === id);
    if (!product) throw new ApiError(404, "Product not found.");
    product.status = status;
    product.updatedAt = new Date().toISOString();
    return toProduct(id, viewer);
  },

  inventorySummary: async (viewer: Viewer): Promise<InventorySummary> => {
    await wait();
    const tracked = store.variants.filter(
      (v) => v.trackStock && v.status === "ACTIVE" && store.products.find((p) => p.id === v.productId)?.status === "ACTIVE",
    );
    return {
      trackedItems: tracked.length,
      lowStock: tracked.filter(isLow).length,
      outOfStock: tracked.filter(isOut).length,
      ...(viewer.canViewCost && {
        stockValue: tracked.reduce((sum, v) => {
          const unit = unitById(v.unitId);
          return sum + Math.max(0, stockValue(fromMilli(v.quantityMilli ?? 0, unit.precision), v.cost ?? 0));
        }, 0),
      }),
    };
  },

  inventory: async (
    viewer: Viewer,
    { page, search, categoryId, filter }: ListInventoryParams,
  ): Promise<Paginated<InventoryRow>> => {
    await wait();
    const rows = store.variants
      .filter((v) => v.trackStock && v.status === "ACTIVE")
      .map((v) => ({ v, p: store.products.find((p) => p.id === v.productId)! }))
      .filter(({ p }) => p.status === "ACTIVE")
      .filter(({ p }) => !categoryId || p.categoryId === categoryId)
      .filter(({ v, p }) => !search || matches(p.name, search) || matches(v.name, search) || matches(v.sku, search))
      .filter(({ v }) => (filter === "low" ? isLow(v) : filter === "out" ? isOut(v) : true))
      // Most urgent first: out of stock, then low, then the rest by name.
      .sort((a, b) => {
        const rank = (v: StoredVariant) => (isOut(v) ? 0 : isLow(v) ? 1 : 2);
        return rank(a.v) - rank(b.v) || a.p.name.localeCompare(b.p.name) || a.v.sortOrder - b.v.sortOrder;
      })
      .map(({ v, p }): InventoryRow => {
        const unit = unitById(v.unitId);
        const quantity = fromMilli(v.quantityMilli ?? 0, unit.precision);
        return {
          product: { id: p.id, name: p.name, category: categoryName(p.categoryId) },
          variant: { id: v.id, name: v.name, sku: v.sku, unit },
          location: MAIN_STORE,
          quantity,
          lowStockThreshold: v.lowMilli === null ? null : fromMilli(v.lowMilli, unit.precision),
          isLow: isLow(v),
          isOut: isOut(v),
          ...(viewer.canViewCost && {
            cost: v.cost,
            stockValue: v.cost === null ? null : Math.max(0, stockValue(quantity, v.cost)),
          }),
        };
      });
    return paginate(rows, page);
  },

  movements: async (viewer: Viewer, variantId: string): Promise<StockMovement[]> => {
    await wait();
    const variant = trackedVariant(variantId);
    const unit = unitById(variant.unitId);
    return store.movements
      .filter((m) => m.variantId === variantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((m) => ({
        id: m.id,
        type: m.type,
        quantity: fromMilli(m.deltaMilli, unit.precision),
        balance: fromMilli(m.balanceMilli, unit.precision),
        unitCost: viewer.canViewCost ? m.unitCost : null,
        reason: m.reason,
        createdBy: m.createdBy,
        approvedBy: m.approvedBy,
        createdAt: m.createdAt,
      }));
  },

  restock: async (viewer: Viewer, variantId: string, input: RestockInput) => {
    await wait();
    const variant = trackedVariant(variantId);
    recordMovement(variant, {
      type: "RESTOCK",
      deltaMilli: toMilli(input.quantity),
      unitCost: viewer.canViewCost ? input.unitCost : null,
      reason: input.reason,
      createdBy: viewer.name,
      approvedBy: null,
    });
    // The latest purchase cost becomes the item's cost; the ledger keeps the history.
    if (viewer.canViewCost && input.unitCost !== null) variant.cost = input.unitCost;
  },

  adjust: async (viewer: Viewer, variantId: string, input: AdjustmentInput, allowNegativeStock: boolean) => {
    await wait();
    const variant = trackedVariant(variantId);
    const unit = unitById(variant.unitId);
    const current = variant.quantityMilli ?? 0;
    const delta =
      input.type === "COUNT"
        ? toMilli(input.countedQty) - current
        : input.type === "WASTE"
          ? -Math.abs(toMilli(input.quantity))
          : toMilli(input.quantity);

    if (delta === 0) throw new ApiError(400, "That count matches what's on hand. Nothing to record.");

    const goesNegative = current + delta < 0;
    const overridden = goesNegative && !allowNegativeStock && input.override && viewer.isAdmin;
    if (goesNegative && !allowNegativeStock && !overridden) {
      throw new ApiError(409, `Only ${fromMilli(Math.max(0, current), unit.precision)} ${unit.symbol} left.`);
    }

    recordMovement(variant, {
      type: input.type,
      deltaMilli: delta,
      unitCost: null,
      reason: input.reason,
      createdBy: viewer.name,
      approvedBy: overridden ? viewer.name : null,
    });
  },
};
