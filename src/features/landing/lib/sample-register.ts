import { Coffee, Croissant, CupSoda, Sandwich, type LucideIcon } from "lucide-react";
import type { CartLine, CartModifier, OrderDiscount } from "@/features/register/types";

/**
 * The landing page's example café (#138, #150): made-up products in
 * centavos, as the app stores prices, sold through the Register's own cart
 * model (`CartLine`, priced by `priceCart`). Nothing here comes from or goes
 * to the API.
 */

export const CATEGORIES = [
  { id: "coffee", label: "Coffee", icon: Coffee },
  { id: "non-coffee", label: "Non-coffee", icon: CupSoda },
  { id: "pastries", label: "Pastries", icon: Croissant },
  { id: "meals", label: "Meals", icon: Sandwich },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[];

export type CategoryId = (typeof CATEGORIES)[number]["id"];

/** The choices a drink asks for, as the app's modifier groups would offer them. */
export type Options = "milk" | "shot" | "milk-shot";

export type SampleProduct = { id: string; name: string; price: number; category: CategoryId; options?: Options };

export const PRODUCTS: SampleProduct[] = [
  { id: "spanish-latte", name: "Iced Spanish Latte", price: 16500, category: "coffee", options: "milk-shot" },
  { id: "americano", name: "Americano", price: 12000, category: "coffee", options: "shot" },
  { id: "latte", name: "Caffè Latte", price: 15000, category: "coffee", options: "milk-shot" },
  { id: "matcha", name: "Matcha Latte", price: 17500, category: "non-coffee", options: "milk" },
  { id: "calamansi", name: "Calamansi Cooler", price: 11000, category: "non-coffee" },
  { id: "ensaymada", name: "Ensaymada", price: 8500, category: "pastries" },
  { id: "ube-pandesal", name: "Ube Cheese Pandesal", price: 4500, category: "pastries" },
  { id: "banana-bread", name: "Banana Bread", price: 9500, category: "pastries" },
  { id: "pesto-sandwich", name: "Chicken Pesto Sandwich", price: 21000, category: "meals" },
  { id: "tuna-melt", name: "Tuna Melt", price: 19500, category: "meals" },
];

export const categoryOf = (product: SampleProduct) => CATEGORIES.find((c) => c.id === product.category)!;

/** Milk: pick one (a required group). */
export const MILK: CartModifier[] = [
  { id: "milk-whole", groupName: "Milk", name: "Whole milk", priceDelta: 0 },
  { id: "milk-oat", groupName: "Milk", name: "Oat milk", priceDelta: 2000 },
];
/** Extras: optional. */
export const EXTRA_SHOT: CartModifier = { id: "extra-shot", groupName: "Extras", name: "Extra shot", priceDelta: 3000 };

export const hasMilk = (p: SampleProduct) => p.options === "milk" || p.options === "milk-shot";
export const hasShot = (p: SampleProduct) => p.options === "shot" || p.options === "milk-shot";

const PIECE = { id: "pc", name: "piece", symbol: "pc", precision: 0 };

/**
 * A cart line as the Register makes one: the product with the modifiers
 * chosen, priced with them, keyed by both, so a latte with oat milk and one
 * with whole milk are two lines.
 */
export function toCartLine(product: SampleProduct, modifiers: CartModifier[], quantity: number): CartLine {
  return {
    key: [product.id, ...modifiers.map((m) => m.id)].join("+"),
    variantId: product.id,
    productId: product.id,
    productName: product.name,
    variantName: null,
    imageUrl: null,
    unit: PIECE,
    unitPrice: product.price + modifiers.reduce((sum, m) => sum + m.priceDelta, 0),
    modifiers,
    quantity: String(quantity),
    lineDiscount: 0,
    special: false,
    onHand: null,
  };
}

const product = (id: string) => PRODUCTS.find((p) => p.id === id)!;

/**
 * The cart a visitor finds when the page opens: two lattes with whole milk,
 * an ensaymada and an ube cheese pandesal. ₱460.00 with VAT.
 */
export const STARTING_LINES: CartLine[] = [
  toCartLine(product("spanish-latte"), [MILK[0]], 2),
  toCartLine(product("ensaymada"), [], 1),
  toCartLine(product("ube-pandesal"), [], 1),
];

/** The Register's payment methods (Other left out of the example). */
export const PAYMENTS = [
  { id: "CASH", label: "Cash" },
  { id: "GCASH", label: "GCash" },
  { id: "CARD", label: "Card" },
] as const;
export type SamplePayment = (typeof PAYMENTS)[number]["id"];

/** The discounts the demo offers: an order discount, or Senior Citizen / PWD on every item. */
export const DISCOUNTS = {
  none: { label: "No discount" },
  order: { label: "10% off the order" },
  senior: { label: "Senior Citizen or PWD" },
} as const;
export type SampleDiscount = keyof typeof DISCOUNTS;

export const ORDER_DISCOUNT: OrderDiscount = { type: "PERCENT", value: 10, reason: "10% promo (example)" };
