import type {
  AnalyticsRange,
  AnalyticsScope,
  CategorySales,
  DailySales,
  HourlySales,
  PaymentMix,
  SalesAnalytics,
  TopProduct,
} from "../types";
import { RANGE_OPTIONS } from "../types";

/**
 * Placeholder sales figures until pos-api records sales. Every number is
 * derived from a seeded generator keyed on the calendar date (and, for the
 * "mine" scope, the user), so the same day always has the same sales — the
 * 7-day view is literally the last 7 days of the 30-day view, and reloading
 * never reshuffles anything.
 */

const DAY = 24 * 60 * 60 * 1000;
const OPEN_HOUR = 8; // 8 AM; the 13 hourly weights below run to the 8 PM hour

const PRODUCTS: { name: string; category: string; price: number; popularity: number }[] = [
  { name: "Iced Spanish Latte", category: "Beverages", price: 165, popularity: 10 },
  { name: "Brewed Coffee", category: "Beverages", price: 95, popularity: 9 },
  { name: "Bottled Water 500ml", category: "Beverages", price: 25, popularity: 8 },
  { name: "Chicken Adobo Rice Bowl", category: "Meals", price: 189, popularity: 7 },
  { name: "Pork Sisig Rice Bowl", category: "Meals", price: 199, popularity: 6 },
  { name: "Ensaymada", category: "Bakery", price: 55, popularity: 7 },
  { name: "Pandesal (10 pcs)", category: "Bakery", price: 60, popularity: 6 },
  { name: "Chocolate Chip Cookie", category: "Bakery", price: 45, popularity: 5 },
  { name: "Potato Chips", category: "Snacks", price: 49, popularity: 5 },
  { name: "Banana Chips", category: "Snacks", price: 39, popularity: 3 },
  { name: "Tote Bag", category: "Merchandise", price: 350, popularity: 1 },
];

const CATEGORY_WEIGHTS: Record<string, number> = {
  Beverages: 0.38,
  Meals: 0.27,
  Bakery: 0.18,
  Snacks: 0.11,
  Merchandise: 0.06,
};

// Share of each open hour in a day's sales: morning coffee, a lunch peak,
// a smaller after-work bump.
const HOUR_WEIGHTS = [4, 7, 8, 7, 11, 10, 6, 5, 6, 8, 9, 6, 3];

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — small, fast, good enough for believable sample data. */
function prng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** One day's sales — a function of the date alone (plus scope), never of the range. */
function dailySales(date: Date, seed: string, scale: number): DailySales {
  const rand = prng(hash(`${seed}|${isoDate(date)}`));
  const weekday = date.getDay();
  const weekendLift = weekday === 0 || weekday === 6 ? 1.3 : weekday === 5 ? 1.15 : 1;
  // Slow upward drift over the year so longer ranges show a trend.
  const trend = 1 + (date.getTime() / DAY - 20000) * 0.0006;
  const revenue = Math.round(24000 * weekendLift * trend * (0.82 + rand() * 0.36) * scale);
  const averageTicket = 175 + rand() * 60;
  return { date: isoDate(date), revenue, transactions: Math.max(1, Math.round(revenue / averageTicket)) };
}

function sum<T>(items: T[], pick: (item: T) => number) {
  return items.reduce((total, item) => total + pick(item), 0);
}

export function buildSalesSample(
  range: AnalyticsRange,
  scope: AnalyticsScope,
  userId: string,
  now = new Date(),
): SalesAnalytics {
  const days = RANGE_OPTIONS.find((r) => r.value === range)!.days;
  // An employee's share of store sales — roughly one of four cashiers.
  const scale = scope === "store" ? 1 : 0.27;
  const seed = scope === "store" ? "store" : `user:${userId}`;

  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const dayAt = (offset: number) => new Date(today.getTime() - offset * DAY);

  const daily = Array.from({ length: days }, (_, i) => dailySales(dayAt(days - 1 - i), seed, scale));
  const previous = Array.from({ length: days }, (_, i) => dailySales(dayAt(2 * days - 1 - i), seed, scale));

  const revenue = sum(daily, (d) => d.revenue);
  const transactions = sum(daily, (d) => d.transactions);
  const prevRevenue = sum(previous, (d) => d.revenue);
  const prevTransactions = sum(previous, (d) => d.transactions);

  const rand = prng(hash(`${seed}|${range}|${isoDate(today)}`));
  const jitter = (spread: number) => 1 - spread / 2 + rand() * spread;

  const weightTotal = sum(HOUR_WEIGHTS, (w) => w);
  const hourly: HourlySales[] = HOUR_WEIGHTS.map((weight, i) => ({
    hour: OPEN_HOUR + i,
    revenue: Math.round((revenue / days) * (weight / weightTotal) * jitter(0.2)),
  }));

  const byCategory: CategorySales[] = Object.entries(CATEGORY_WEIGHTS)
    .map(([category, weight]) => ({ category, revenue: Math.round(revenue * weight * jitter(0.25)) }))
    .sort((a, b) => b.revenue - a.revenue);

  const mixWeights = { cash: 0.5 * jitter(0.2), gcash: 0.35 * jitter(0.2), card: 0.15 * jitter(0.2) };
  const mixTotal = mixWeights.cash + mixWeights.gcash + mixWeights.card;
  const paymentMix: PaymentMix[] = (["cash", "gcash", "card"] as const).map((method) => ({
    method,
    revenue: Math.round((revenue * mixWeights[method]) / mixTotal),
    transactions: Math.round((transactions * mixWeights[method]) / mixTotal),
  }));

  const popularityTotal = sum(PRODUCTS, (p) => p.popularity);
  const itemsSold = Math.round(transactions * 2.1);
  const topProducts: TopProduct[] = PRODUCTS.map((product) => {
    const quantity = Math.round(((itemsSold * product.popularity) / popularityTotal) * jitter(0.4));
    return { name: product.name, category: product.category, quantity, revenue: quantity * product.price };
  })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    range,
    scope,
    summary: {
      revenue: { value: revenue, previous: prevRevenue },
      transactions: { value: transactions, previous: prevTransactions },
      averageSale: { value: revenue / transactions, previous: prevRevenue / prevTransactions },
      itemsSold: { value: itemsSold, previous: Math.round(prevTransactions * 2.1) },
    },
    daily,
    hourly,
    byCategory,
    paymentMix,
    topProducts,
  };
}
