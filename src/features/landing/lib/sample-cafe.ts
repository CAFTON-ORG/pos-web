/**
 * The sample café the landing page shows in its own drawings of the app (the
 * Register in the hero, the current sale, the stock list): the Coffee Shop's
 * menu, prices and stock as they are in the screenshots, so the drawings and
 * the real screens agree. Photos are the products' own, in
 * `public/landing/products/` (320 px squares).
 */
export type SampleProduct = {
  id: string;
  name: string;
  price: number;
  photo: string;
  /** Out of stock in the sample café: shown, but can't be added. */
  out?: boolean;
};

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  { id: "americano", name: "Americano", price: 120, photo: "/landing/products/americano.jpg" },
  { id: "banana", name: "Banana Bread", price: 95, photo: "/landing/products/banana-bread.jpg", out: true },
  { id: "latte", name: "Caffè Latte", price: 150, photo: "/landing/products/caffe-latte.jpg" },
  { id: "sandwich", name: "Chicken Pesto Sandwich", price: 210, photo: "/landing/products/chicken-pesto-sandwich.jpg" },
  { id: "ensaymada", name: "Ensaymada", price: 85, photo: "/landing/products/ensaymada.jpg" },
  { id: "iced", name: "Iced Spanish Latte", price: 175, photo: "/landing/products/iced-spanish-latte.jpg" },
  { id: "matcha", name: "Matcha Latte", price: 175, photo: "/landing/products/matcha-latte.jpg" },
  { id: "ube", name: "Ube Cheese Pandesal", price: 45, photo: "/landing/products/ube-cheese-pandesal.jpg" },
];

/** The sale in the screenshots: two Iced Spanish Lattes, an Ensaymada and an Ube Cheese Pandesal, ₱480. */
export const SAMPLE_SALE: Record<string, number> = { iced: 2, ensaymada: 1, ube: 1 };

export function sampleProduct(id: string): SampleProduct {
  const product = SAMPLE_PRODUCTS.find((p) => p.id === id);
  if (!product) throw new Error(`No sample product ${id}`);
  return product;
}

/** Pesos as the app writes them: ₱1,234.00. */
export function peso(amount: number): string {
  return `₱${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** The lines of a sale, in the order they were added. */
export function saleLines(sale: Record<string, number>) {
  return Object.entries(sale).map(([id, qty]) => {
    const product = sampleProduct(id);
    return { product, qty, sum: product.price * qty };
  });
}

/** The sample café's stock list, as the inventory overview shows it (Dec 20). */
export const SAMPLE_STOCK: { name: string; qty: number; status: "out" | "low" | "ok" }[] = [
  { name: "Banana Bread", qty: 0, status: "out" },
  { name: "Matcha Latte", qty: 5, status: "low" },
  { name: "Ube Cheese Pandesal", qty: 3, status: "low" },
  { name: "Americano", qty: 88, status: "ok" },
  { name: "Caffè Latte", qty: 79, status: "ok" },
  { name: "Chicken Pesto Sandwich", qty: 13, status: "ok" },
  { name: "Ensaymada", qty: 21, status: "ok" },
];
