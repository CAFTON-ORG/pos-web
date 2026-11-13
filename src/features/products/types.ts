/**
 * Shapes returned and accepted by pos-api's catalog and inventory endpoints:
 * - money is whole centavos (`14500` = ₱145.00)
 * - quantities are strings at the unit's precision (`"1.500"`), never floats
 */

export type CatalogStatus = "ACTIVE" | "ARCHIVED";

export type StockMovementType =
  | "INITIAL"
  | "RESTOCK"
  | "ADJUSTMENT"
  | "COUNT"
  | "WASTE"
  | "SALE"
  | "RETURN"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "RECEIPT"
  | "PURCHASE_RETURN";

/** Why stock was corrected by hand (adjustments, counts, waste). */
export type StockReasonCode = "DAMAGED" | "MISSING" | "EXPIRED" | "CORRECTION" | "FOUND" | "OTHER";

export const REASON_CODES: { value: StockReasonCode; label: string; description: string }[] = [
  { value: "DAMAGED", label: "Damaged", description: "Broken, spoiled or unsellable" },
  { value: "MISSING", label: "Missing", description: "Can't be found: lost or stolen" },
  { value: "EXPIRED", label: "Expired", description: "Past its date" },
  { value: "CORRECTION", label: "Correction", description: "Fixing a mistake in the count or a delivery" },
  { value: "FOUND", label: "Found", description: "Turned up after being written off" },
  { value: "OTHER", label: "Other", description: "Explained in the note" },
];

export const reasonLabel = (code: StockReasonCode | null) =>
  code ? (REASON_CODES.find((r) => r.value === code)?.label ?? code) : null;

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
  // BIR registration details, as the store's registration words them. Each prints only when set.
  /** e.g. "SALES INVOICE", above the receipt number. */
  invoiceTitle: string | null;
  /** Machine Identification Number, at the top. */
  machineId: string | null;
  serialNo: string | null;
  /** Permit to Use no. and its date issued, at the bottom. */
  ptuNo: string | null;
  ptuDateIssued: string | null;
  /** The POS provider: name, address, TIN, accreditation no. and dates, at the bottom. */
  providerDetails: string | null;
  /** A closing statement, e.g. the one the store's registration requires on non-VAT invoices. */
  invoiceNotice: string | null;
  /** Keep the "Zero-Rated Sales" line on VAT receipts though the store never has any. */
  showZeroRated: boolean;
  /** When the details were last saved, and by whom; null before the first save. */
  updatedAt: string | null;
  updatedBy: { id: string; name: string } | null;
};

/** What saving the store's details sends: the profile without the URL, which pos-api works out. */
export type StoreProfileInput = Partial<Omit<StoreProfile, "logoUrl" | "updatedAt" | "updatedBy">> & {
  /** When the copy being edited was saved (null: never). pos-api refuses the save (409) if it has changed since. */
  expectedUpdatedAt?: string | null;
};

/** How the store sells. Changed by admins in Settings; applies from the next sale, never to past ones. */
export type StoreSetup = { vatRegistered: boolean; allowNegativeStock: boolean };

/**
 * Purchasing & inventory preferences: the defaults new documents start from
 * (Settings → Store setup). Never applied to what's already made.
 */
export type StorePreferenceFields = {
  /** Days to pay suppliers without their own terms; null: due on the invoice date. */
  defaultPaymentTermsDays: number | null;
  /** Where orders and deliveries go unless another location is picked. */
  defaultReceivingLocationId: string | null;
  /** Anyone confirming a delivery may accept more than the order asked for. */
  allowOverReceive: boolean;
  /** The low-stock line new items start with ("5", "2.5"). */
  defaultLowStockThreshold: string | null;
  /** How far slow movers look back. */
  slowMoverDays: number;
  /** What a returned line starts on: Restock, or nothing (the cashier picks). */
  defaultReturnDisposition: "RESTOCK" | "ASK";
};

export type StorePreferences = StorePreferenceFields & {
  defaultReceivingLocation: { id: string; name: string; status: "ACTIVE" | "ARCHIVED" } | null;
  updatedAt: string | null;
  updatedBy: { id: string; name: string } | null;
};

export type StoreSettings = StoreSetup & {
  setupUpdatedAt: string | null;
  setupUpdatedBy: { id: string; name: string } | null;
  store: StoreProfile;
  preferences: StorePreferences;
};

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
  /** Choices the Register asks for when it's added, in order (active groups only). */
  modifierGroups: ProductModifierGroup[];
  createdAt: string;
  updatedAt: string;
};

/** A modifier as a product offers it: what it adds to the price, centavos. */
export type ProductModifier = { id: string; name: string; priceDelta: number };

/** A set of choices on a product: pick between `minSelect` (0: optional) and `maxSelect`. */
export type ProductModifierGroup = {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  modifiers: ProductModifier[];
};

/** `GET /api/modifier-groups`: a group as the catalog manages it. */
export type ModifierGroup = Omit<ProductModifierGroup, "modifiers"> & {
  status: CatalogStatus;
  /** Products offering it. */
  productCount: number;
  modifiers: (ProductModifier & {
    /** What it adds to the item's cost. Absent without COST_VIEW. */
    costDelta?: number | null;
    /** The add-on whose stock it uses, and how much per item sold. */
    item: { variantId: string; label: string; unit: string; quantity: string } | null;
  })[];
};

export type ModifierGroupInput = {
  name: string;
  minSelect: number;
  maxSelect: number;
  modifiers: {
    id?: string;
    name: string;
    priceDelta: number;
    costDelta: number | null;
    variantId: string | null;
    stockQuantity: string | null;
  }[];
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
  /** Everything on hand added up, whatever its unit: a rough size, not a count. */
  unitsOnHand: number;
  /** Items in stock per category, most valuable first; `value` only with COST_VIEW. */
  byCategory: { category: string | null; items: number; value?: number }[];
};

export type StockMovement = {
  id: string;
  type: StockMovementType;
  /** Signed: "+20", "-2.500". */
  quantity: string;
  balance: string;
  unitCost: number | null;
  reason: string | null;
  /** Where it happened: history covers every location. */
  location: { id: string; name: string };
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
  /** The modifier groups it offers, in order. Left out: unchanged. */
  modifierGroupIds?: string[];
};

export type RestockInput = { quantity: string; unitCost: number | null; reason: string | null };

export type AdjustmentInput = { reason: string; reasonCode: StockReasonCode | null; override?: boolean } & (
  { type: "ADJUSTMENT" | "WASTE"; quantity: string } | { type: "COUNT"; countedQty: string }
);

export const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  INITIAL: "Opening stock",
  RESTOCK: "Restock",
  ADJUSTMENT: "Adjustment",
  COUNT: "Count",
  WASTE: "Waste",
  SALE: "Sale",
  RETURN: "Return",
  TRANSFER_OUT: "Transfer out",
  TRANSFER_IN: "Transfer in",
  RECEIPT: "Goods received",
  PURCHASE_RETURN: "Returned to supplier",
};
