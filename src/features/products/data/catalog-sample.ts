import type { CatalogStatus, StockMovementType } from "../types";
import { toMilli } from "../lib/quantity";

/**
 * Placeholder catalog until pos-api ships product management. It mixes a
 * café, a grocery, apparel and hardware on purpose: the catalog is
 * business-neutral, so the screens must read right for all of them.
 *
 * Quantities are held as whole thousandths ("milli-units") so the mock does
 * the same exact arithmetic pos-api will do with `Decimal(14, 3)`.
 */

export type StoredUnit = { id: string; name: string; symbol: string; precision: number };
export type StoredCategory = { id: string; name: string };

export type StoredProduct = {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  imageUrl: string | null;
  status: CatalogStatus;
  createdAt: string;
  updatedAt: string;
};

export type StoredVariant = {
  id: string;
  productId: string;
  name: string;
  unitId: string;
  sku: string | null;
  barcode: string | null;
  price: number;
  cost: number | null;
  trackStock: boolean;
  status: CatalogStatus;
  sortOrder: number;
  /** Null when stock isn't tracked. */
  quantityMilli: number | null;
  lowMilli: number | null;
};

export type StoredMovement = {
  id: string;
  variantId: string;
  type: StockMovementType;
  deltaMilli: number;
  balanceMilli: number;
  unitCost: number | null;
  reason: string | null;
  createdBy: string;
  approvedBy: string | null;
  createdAt: string;
};

export const MAIN_STORE = { id: "loc_main", name: "Main store" };

export const SAMPLE_UNITS: StoredUnit[] = [
  { id: "unit_pc", name: "Piece", symbol: "pc", precision: 0 },
  { id: "unit_kg", name: "Kilogram", symbol: "kg", precision: 3 },
  { id: "unit_g", name: "Gram", symbol: "g", precision: 0 },
  { id: "unit_l", name: "Liter", symbol: "L", precision: 3 },
  { id: "unit_ml", name: "Milliliter", symbol: "mL", precision: 0 },
  { id: "unit_m", name: "Meter", symbol: "m", precision: 2 },
];

export const SAMPLE_CATEGORIES: StoredCategory[] = [
  { id: "cat_beverages", name: "Beverages" },
  { id: "cat_bakery", name: "Bakery" },
  { id: "cat_grocery", name: "Grocery" },
  { id: "cat_snacks", name: "Snacks" },
  { id: "cat_household", name: "Household" },
  { id: "cat_apparel", name: "Apparel" },
  { id: "cat_hardware", name: "Hardware" },
];

/** Staff names shown in stock history. Sample people, not real accounts. */
const STAFF = { admin: "Store Admin", clerk: "Marco Santos" };

type VariantSpec = {
  name: string;
  unit: string;
  price: number;
  cost: number | null;
  sku?: string;
  barcode?: string;
  /** Omit for untracked (made to order, services). */
  stock?: string;
  low?: string;
};

type ProductSpec = {
  name: string;
  category: string | null;
  description?: string;
  status?: CatalogStatus;
  daysAgo: number;
  variants: VariantSpec[];
};

const PRODUCTS: ProductSpec[] = [
  {
    name: "Iced Spanish Latte",
    category: "cat_beverages",
    description: "Espresso, condensed milk and fresh milk over ice.",
    daysAgo: 40,
    variants: [
      { name: "12oz", unit: "unit_pc", price: 14500, cost: 5200, sku: "BEV-ISL-12" },
      { name: "16oz", unit: "unit_pc", price: 16500, cost: 6100, sku: "BEV-ISL-16" },
    ],
  },
  {
    name: "Bottled Water 500ml",
    category: "cat_beverages",
    daysAgo: 38,
    variants: [
      { name: "Regular", unit: "unit_pc", price: 2500, cost: 1200, barcode: "4800049720114", stock: "64", low: "24" },
    ],
  },
  {
    name: "Ensaymada",
    category: "cat_bakery",
    description: "Baked fresh every morning.",
    daysAgo: 35,
    variants: [{ name: "Regular", unit: "unit_pc", price: 5500, cost: 2200, sku: "BKY-ENS", stock: "6", low: "10" }],
  },
  {
    name: "Pandesal",
    category: "cat_bakery",
    daysAgo: 35,
    variants: [{ name: "Pack of 10", unit: "unit_pc", price: 6000, cost: 2800, sku: "BKY-PDS-10", stock: "0", low: "5" }],
  },
  {
    name: "Jasmine Rice",
    category: "cat_grocery",
    description: "Sold loose by the kilo or by the sealed sack.",
    daysAgo: 30,
    variants: [
      { name: "Per kilo", unit: "unit_kg", price: 6000, cost: 4800, sku: "GRC-RICE-KG", stock: "50.000", low: "10.000" },
      {
        name: "25 kg sack",
        unit: "unit_pc",
        price: 145000,
        cost: 118000,
        barcode: "4800000123456",
        stock: "8",
        low: "3",
      },
    ],
  },
  {
    name: "Brown Eggs",
    category: "cat_grocery",
    daysAgo: 28,
    variants: [
      { name: "Tray of 30", unit: "unit_pc", price: 28500, cost: 24000, sku: "GRC-EGG-30", stock: "12", low: "4" },
      { name: "Half dozen", unit: "unit_pc", price: 6200, cost: 5000, sku: "GRC-EGG-6", stock: "3", low: "5" },
    ],
  },
  {
    name: "Cooking Oil",
    category: "cat_grocery",
    daysAgo: 26,
    variants: [
      { name: "1 L bottle", unit: "unit_pc", price: 12800, cost: 10400, barcode: "4800016551023", stock: "22", low: "6" },
      { name: "Refill", unit: "unit_l", price: 11000, cost: 8800, sku: "GRC-OIL-REFILL", stock: "37.500", low: "10.000" },
    ],
  },
  {
    name: "Potato Chips",
    category: "cat_snacks",
    daysAgo: 24,
    variants: [{ name: "Regular", unit: "unit_pc", price: 4900, cost: 3300, barcode: "4800092110253", stock: "2", low: "12" }],
  },
  {
    name: "Banana Chips",
    category: "cat_snacks",
    daysAgo: 24,
    variants: [{ name: "100 g pack", unit: "unit_pc", price: 3900, cost: 2400, sku: "SNK-BAN-100", stock: "28", low: "10" }],
  },
  {
    name: "Dishwashing Liquid",
    category: "cat_household",
    daysAgo: 20,
    variants: [
      { name: "250 mL bottle", unit: "unit_pc", price: 3900, cost: 3000, barcode: "4800888141125", stock: "30", low: "8" },
      { name: "Refill", unit: "unit_ml", price: 12, cost: 8, sku: "HH-DISH-REFILL", stock: "5400", low: "2000" },
    ],
  },
  {
    name: "Classic Crew Tee",
    category: "cat_apparel",
    description: "100% cotton, regular fit.",
    daysAgo: 18,
    variants: [
      { name: "Black / M", unit: "unit_pc", price: 49900, cost: 21000, sku: "APP-TEE-BLK-M", stock: "14", low: "5" },
      { name: "Black / L", unit: "unit_pc", price: 49900, cost: 21000, sku: "APP-TEE-BLK-L", stock: "4", low: "5" },
      { name: "White / M", unit: "unit_pc", price: 49900, cost: 21000, sku: "APP-TEE-WHT-M", stock: "0", low: "5" },
    ],
  },
  {
    name: "Canvas Tote Bag",
    category: "cat_apparel",
    daysAgo: 18,
    variants: [{ name: "Regular", unit: "unit_pc", price: 35000, cost: 14000, sku: "APP-TOTE", stock: "25", low: "5" }],
  },
  {
    name: "Nylon Rope 8mm",
    category: "cat_hardware",
    daysAgo: 15,
    variants: [{ name: "Per meter", unit: "unit_m", price: 1800, cost: 900, sku: "HW-ROPE-8", stock: "182.50", low: "50.00" }],
  },
  {
    name: "Wood Screws #8",
    category: "cat_hardware",
    daysAgo: 12,
    variants: [
      { name: "Box of 100", unit: "unit_pc", price: 14500, cost: 9500, sku: "HW-SCR8-100", stock: "18", low: "5" },
      { name: "Loose", unit: "unit_g", price: 45, cost: 28, sku: "HW-SCR8-G", stock: "2400", low: "500" },
    ],
  },
  {
    name: "Electrical Tape",
    category: "cat_hardware",
    daysAgo: 10,
    variants: [{ name: "Regular", unit: "unit_pc", price: 4500, cost: 2800, barcode: "4806512340012", stock: "40", low: "10" }],
  },
  {
    name: "Pumpkin Spice Latte",
    category: "cat_beverages",
    description: "Seasonal. Back in September.",
    status: "ARCHIVED",
    daysAgo: 60,
    variants: [{ name: "16oz", unit: "unit_pc", price: 18500, cost: 7400, sku: "BEV-PSL-16" }],
  },
];

const DAY = 24 * 60 * 60 * 1000;

/** A small, fixed "reasonable amount" per unit for sample waste and count differences. */
function smallStep(precision: number) {
  if (precision === 3) return 750; // 0.750 kg / L
  if (precision === 2) return 1500; // 1.50 m
  return 1000; // 1 pc
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function buildSampleCatalog(now = new Date()) {
  const products: StoredProduct[] = [];
  const variants: StoredVariant[] = [];
  const movements: StoredMovement[] = [];
  const at = (daysAgo: number, hour = 9) => {
    const date = new Date(now.getTime() - daysAgo * DAY);
    date.setHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  for (const spec of PRODUCTS) {
    const productId = `prd_${slug(spec.name)}`;
    products.push({
      id: productId,
      name: spec.name,
      description: spec.description ?? null,
      categoryId: spec.category,
      imageUrl: null,
      status: spec.status ?? "ACTIVE",
      createdAt: at(spec.daysAgo),
      updatedAt: at(Math.max(0, spec.daysAgo - 3)),
    });

    spec.variants.forEach((v, index) => {
      const variantId = `var_${slug(spec.name)}_${slug(v.name)}`;
      const unit = SAMPLE_UNITS.find((u) => u.id === v.unit)!;
      const tracked = v.stock !== undefined;
      variants.push({
        id: variantId,
        productId,
        name: v.name,
        unitId: v.unit,
        sku: v.sku ?? null,
        barcode: v.barcode ?? null,
        price: v.price,
        cost: v.cost,
        trackStock: tracked,
        status: "ACTIVE",
        sortOrder: index,
        quantityMilli: tracked ? toMilli(v.stock!) : null,
        lowMilli: v.low ? toMilli(v.low) : null,
      });
      if (!tracked) return;

      // Work back from today's stock to a believable history:
      // opening stock + restock − waste − count difference = on hand now.
      const current = toMilli(v.stock!);
      const stepSize = 10 ** (3 - unit.precision);
      const waste = smallStep(unit.precision);
      const countDiff = stepSize * Math.max(1, Math.round(smallStep(unit.precision) / stepSize / 2));
      const total = current + waste + countDiff;
      const opening = Math.floor((total * 0.45) / stepSize) * stepSize;
      const restock = total - opening;

      const history: Omit<StoredMovement, "id" | "variantId" | "balanceMilli">[] = [
        {
          type: "INITIAL",
          deltaMilli: opening,
          unitCost: v.cost,
          reason: "Opening stock",
          createdBy: STAFF.admin,
          approvedBy: null,
          createdAt: at(spec.daysAgo, 8),
        },
        {
          type: "RESTOCK",
          deltaMilli: restock,
          unitCost: v.cost,
          reason: `Supplier delivery, invoice ${10400 + products.length * 7 + index}`,
          createdBy: index % 2 === 0 ? STAFF.clerk : STAFF.admin,
          approvedBy: null,
          createdAt: at(Math.max(1, spec.daysAgo - 9), 10),
        },
        {
          type: "WASTE",
          deltaMilli: -waste,
          unitCost: null,
          reason: unit.precision > 0 ? "Spillage while measuring" : "Damaged in storage",
          createdBy: STAFF.clerk,
          approvedBy: null,
          createdAt: at(Math.max(1, spec.daysAgo - 14), 15),
        },
        {
          type: "COUNT",
          deltaMilli: -countDiff,
          unitCost: null,
          reason: "Weekly stocktake",
          createdBy: STAFF.admin,
          approvedBy: null,
          createdAt: at(1, 18),
        },
      ];

      let balance = 0;
      history.forEach((movement, i) => {
        balance += movement.deltaMilli;
        movements.push({ ...movement, id: `mov_${variantId}_${i}`, variantId, balanceMilli: balance });
      });
    });
  }

  return { products, variants, movements };
}
