/**
 * Shapes returned and accepted by pos-api's catalog and inventory endpoints:
 * - money is whole centavos (`14500` = ₱145.00)
 * - quantities are strings at the unit's precision (`"1.500"`), never floats
 */

export type CatalogStatus = "ACTIVE" | "ARCHIVED";

export type StockMovementType = "INITIAL" | "RESTOCK" | "ADJUSTMENT" | "COUNT" | "WASTE" | "SALE";

/** Store-wide settings from GET /api/settings. */
/** The store's own details, printed on receipts. Admins edit them in Settings. */
export type StoreProfile = {
  name: string;
  address: string | null;
  tin: string | null;
  phone: string | null;
  /** Extra lines under the address: branch, opening hours. */
  receiptHeader: string | null;
  receiptFooter: string | null;
  /** The logo's File id: sent back on save to keep it, null to remove it. */
  logoFileId: string | null;
  /** Where to show and print the logo from; null without one. */
  logoUrl: string | null;
};

/** What saving the store's details sends: the profile without the URL, which pos-api works out. */
export type StoreProfileInput = Omit<StoreProfile, "logoUrl">;

export type StoreSettings = { allowNegativeStock: boolean; vatRegistered: boolean; store: StoreProfile };

export type { Permission } from "@/features/auth/types";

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
  status: CatalogStatus;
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
  /** Position among the Register's quick keys (0 first); null when it isn't one. */
  pinnedOrder: number | null;
  category: { id: string; name: string } | null;
  /** The photo's File id (pos-api's File table). Sent back on save to keep the photo. */
  imageFileId: string | null;
  /** Where to show the photo from; null without a photo. */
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
  imageFileId: string | null;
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
  SALE: "Sale",
};
