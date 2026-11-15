import type { HourlySales, Metric, TopProduct } from "@/features/analytics/types";
import type { StoreProfile } from "@/features/products/types";
import { saleFromCart } from "@/features/receipts/lib/sample-sale";
import { PRODUCTS, STARTING_LINES } from "./sample-register";

/**
 * The landing page's one example café (#146), shared by every product
 * preview so their numbers agree: the Register sells the products in
 * `sample-register.ts`, and the dashboard, stock, purchasing and reports here
 * describe the same day at the same shop. Made up, and marked as an example
 * wherever it shows. Each part is in the unit its component takes: analytics
 * in pesos, reports in centavos, stock as quantity strings.
 */

export const SAMPLE_STORE = { name: "Kapé Kanto", location: "Main store" } as const;

/* ---------- Receipt ---------- */

/** The café as its receipts print it: a VAT-registered store with BIR details. */
export const RECEIPT_STORE: StoreProfile = {
  name: SAMPLE_STORE.name,
  address: "12 Maginhawa St., Quezon City",
  tin: "000-123-456-00000",
  phone: null,
  receiptHeader: "Open daily, 7 AM to 9 PM",
  receiptFooter: null,
  logoFileId: null,
  logoUrl: null,
  invoiceTitle: "SALES INVOICE",
  machineId: null,
  serialNo: null,
  ptuNo: null,
  ptuDateIssued: null,
  providerDetails: null,
  invoiceNotice: null,
  showZeroRated: false,
  updatedAt: null,
  updatedBy: null,
};

/** The Register demo's starting cart, rung up and paid in cash: ₱460.00, ₱500 paid, ₱40 change. */
export const CAFE_SALE = saleFromCart(STARTING_LINES, { vat: true, createdAt: "2026-11-16T12:40:00+08:00" });

/* ---------- Dashboard (analytics, in pesos) ---------- */

/** Today's sales by hour, 7 AM to 6 PM. Adds up to `TODAY.sales.value`. */
export const HOURLY: HourlySales[] = [
  { hour: 7, revenue: 820 },
  { hour: 8, revenue: 2140 },
  { hour: 9, revenue: 1980 },
  { hour: 10, revenue: 1260 },
  { hour: 11, revenue: 1540 },
  { hour: 12, revenue: 2680 },
  { hour: 13, revenue: 2210 },
  { hour: 14, revenue: 1180 },
  { hour: 15, revenue: 1340 },
  { hour: 16, revenue: 1090 },
  { hour: 17, revenue: 980 },
  { hour: 18, revenue: 1020 },
];

const price = (id: string) => PRODUCTS.find((p) => p.id === id)!.price / 100;

/** Today's best sellers, at the Register's prices. */
export const TOP_PRODUCTS: TopProduct[] = [
  { name: "Iced Spanish Latte", category: "Coffee", quantity: 24, revenue: 24 * price("spanish-latte") },
  { name: "Matcha Latte", category: "Non-coffee", quantity: 14, revenue: 14 * price("matcha") },
  { name: "Chicken Pesto Sandwich", category: "Meals", quantity: 9, revenue: 9 * price("pesto-sandwich") },
  { name: "Americano", category: "Coffee", quantity: 15, revenue: 15 * price("americano") },
];

export const TODAY = {
  /** ₱18,240 against ₱16,280 yesterday: up 12%, as the light/dark tile says. */
  sales: { value: HOURLY.reduce((sum, h) => sum + h.revenue, 0), previous: 16280 } satisfies Metric,
  transactions: { value: 96, previous: 88 } satisfies Metric,
  /** The last seven days' sales, today last: the sales tile's sparkline. */
  trend: [15120, 17460, 14980, 16840, 19310, 16280, 18240],
  lowStock: 2,
  outOfStock: 1,
};

/* ---------- Stock (at the main store) ---------- */

export type SampleStockRow = {
  name: string;
  category: string;
  quantity: string;
  unit: string;
  isLow: boolean;
  isOut: boolean;
};

/** What's on hand now. Two low and one out, as the dashboard counts them. */
export const STOCK: SampleStockRow[] = [
  { name: "Espresso beans", category: "Coffee", quantity: "12.5", unit: "kg", isLow: false, isOut: false },
  { name: "Whole milk", category: "Dairy", quantity: "28", unit: "L", isLow: false, isOut: false },
  { name: "Oat milk", category: "Dairy", quantity: "0", unit: "L", isLow: false, isOut: true },
  { name: "Ensaymada", category: "Pastries", quantity: "18", unit: "pc", isLow: false, isOut: false },
  { name: "Ube Cheese Pandesal", category: "Pastries", quantity: "6", unit: "pc", isLow: true, isOut: false },
  { name: "Matcha powder", category: "Non-coffee", quantity: "0.4", unit: "kg", isLow: true, isOut: false },
];

/* ---------- Purchasing (centavos) ---------- */

export const SUPPLIER = "Kusina Supply Co.";

/**
 * One order from the supplier, received in full this morning: the beans, the
 * milk and the ensaymada on hand above. The Ensaymada line is the one the
 * workflow section (#151) follows, because the café sells it as bought.
 */
export const PURCHASE_ORDER = {
  label: "PO-0042",
  orderedAt: "2026-11-14T09:30:00+08:00",
  orderedBy: "Ana",
  lines: [
    { name: "Espresso beans", quantity: "10", unit: "kg", unitCost: 85000 },
    { name: "Whole milk", quantity: "24", unit: "L", unitCost: 9500 },
    { name: "Ensaymada", quantity: "24", unit: "pc", unitCost: 4500 },
  ],
};
export const PURCHASE_ORDER_TOTAL = PURCHASE_ORDER.lines.reduce(
  (sum, line) => sum + Number(line.quantity) * line.unitCost,
  0,
);

export const GOODS_RECEIPT = {
  label: "GR-0031",
  receivedAt: "2026-11-16T08:05:00+08:00",
  receivedBy: "Marco",
};

/**
 * Ensaymada through the day, for the workflow section (#151): on hand before
 * the delivery, the delivery (the PO's line), sold today (the report's line),
 * and what's left (the inventory list's figure). Checked below.
 */
export const ENSAYMADA = (() => {
  const received = Number(PURCHASE_ORDER.lines.find((l) => l.name === "Ensaymada")!.quantity);
  const before = 15;
  const sold = 21;
  const left = before + received - sold;
  if (String(left) !== STOCK.find((s) => s.name === "Ensaymada")!.quantity) {
    throw new Error("sample-cafe: Ensaymada doesn't add up to the inventory list");
  }
  return {
    before,
    received,
    afterDelivery: before + received,
    sold,
    left,
    unitCost: PURCHASE_ORDER.lines.find((l) => l.name === "Ensaymada")!.unitCost,
    price: PRODUCTS.find((p) => p.id === "ensaymada")!.price,
  };
})();

/* ---------- Reports (centavos) ---------- */

export type SampleReportRow = { product: string; category: string; quantity: number; sales: number };

const sold = (id: string, category: string, quantity: number): SampleReportRow => {
  const product = PRODUCTS.find((p) => p.id === id)!;
  return { product: product.name, category, quantity, sales: quantity * product.price };
};

/**
 * Sales by product, today, best first: the dashboard's top products and the
 * rest of the menu. Adds up to today's total sales (₱18,240).
 */
export const SALES_BY_PRODUCT: SampleReportRow[] = [
  ...TOP_PRODUCTS.map((p) => ({ product: p.name, category: p.category, quantity: p.quantity, sales: p.revenue * 100 })),
  sold("latte", "Coffee", 12),
  sold("ensaymada", "Pastries", 21),
  sold("calamansi", "Non-coffee", 13),
  sold("tuna-melt", "Meals", 7),
  sold("banana-bread", "Pastries", 10),
  sold("ube-pandesal", "Pastries", 18),
];
