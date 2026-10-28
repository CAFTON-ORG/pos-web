/**
 * Shapes follow the pos-api product management plan, so swapping the mock
 * service for real API calls changes nothing above the service layer:
 * - money is whole centavos (`14500` = ₱145.00)
 * - quantities are strings at the unit's precision (`"1.500"`), never floats
 */

export type CatalogStatus = "ACTIVE" | "ARCHIVED";

export type StockMovementType = "INITIAL" | "RESTOCK" | "ADJUSTMENT" | "COUNT" | "WASTE";

/** What an admin can grant an employee. Admins have all of them. */
export type Permission = "INVENTORY_VIEW" | "INVENTORY_RESTOCK" | "INVENTORY_ADJUST" | "COST_VIEW";

export type Unit = {
  id: string;
  name: string;
  symbol: string;
  /** Decimal places a quantity may have: 0 for pc, 3 for kg. */
  precision: number;
};

export type Category = {
  id: string;
  name: string;
  /** Active products in this category. */
  productCount: number;
};

export type StockLocation = { id: string; name: string };

export type ProductVariant = {
  id: string;
  name: string;
  unit: Unit;
  sku: string | null;
  barcode: string | null;
  /** Selling price, centavos per unit. */
  price: number;
  /** What the business pays, centavos per unit. Absent without COST_VIEW. */
  cost?: number | null;
  trackStock: boolean;
  status: CatalogStatus;
  /** On hand at the default location; null when stock isn't tracked. */
  stock: { quantity: string; lowStockThreshold: string | null } | null;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  status: CatalogStatus;
  category: { id: string; name: string } | null;
  /** Local preview URL in the mock; an R2 URL once uploads exist. */
  imageUrl: string | null;
  variants: ProductVariant[];
  createdAt: string;
  updatedAt: string;
};

export type InventoryRow = {
  product: { id: string; name: string; category: string | null };
  variant: { id: string; name: string; sku: string | null; unit: Unit };
  location: StockLocation;
  quantity: string;
  lowStockThreshold: string | null;
  isLow: boolean;
  isOut: boolean;
  /** Absent without COST_VIEW. */
  cost?: number | null;
  /** quantity × cost, centavos. Absent without COST_VIEW. */
  stockValue?: number | null;
};

export type InventorySummary = {
  trackedItems: number;
  lowStock: number;
  outOfStock: number;
  /** Absent without COST_VIEW. */
  stockValue?: number;
};

export type StockMovement = {
  id: string;
  type: StockMovementType;
  /** Signed: "+20", "-2.500". */
  quantity: string;
  balance: string;
  unitCost: number | null;
  reason: string | null;
  createdBy: string;
  approvedBy: string | null;
  createdAt: string;
};

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number };

export type VariantInput = {
  id?: string;
  name: string;
  unitId: string;
  sku: string | null;
  barcode: string | null;
  price: number;
  cost: number | null;
  trackStock: boolean;
  /** Create only; writes an INITIAL movement. */
  initialStock?: string | null;
  lowStockThreshold: string | null;
};

export type ProductInput = {
  name: string;
  description: string | null;
  categoryId: string | null;
  imageUrl: string | null;
  variants: VariantInput[];
};

export type RestockInput = { quantity: string; unitCost: number | null; reason: string | null };

export type AdjustmentInput =
  | { type: "ADJUSTMENT" | "WASTE"; quantity: string; reason: string; override?: boolean }
  | { type: "COUNT"; countedQty: string; reason: string; override?: boolean };

export const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  INITIAL: "Opening stock",
  RESTOCK: "Restock",
  ADJUSTMENT: "Adjustment",
  COUNT: "Count",
  WASTE: "Waste",
};
