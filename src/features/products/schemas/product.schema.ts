import { z } from "zod";
import { centavosToPesos, pesosToCentavos } from "../lib/format";
import { quantityError } from "../lib/quantity";
import type { Product, ProductInput, Unit } from "../types";

const PESOS = /^\d{1,6}(\.\d{1,2})?$/;
const MAX_CENTAVOS = 10_000_000; // ₱100,000

/** Blank or a peso amount with at most centavos precision. */
const money = (label: string, required: boolean) =>
  z
    .string()
    .trim()
    .refine((value) => !required || value.length > 0, `${label} is required.`)
    .refine((value) => !value || PESOS.test(value.replace(/,/g, "")), `Enter ${label.toLowerCase()} like 145 or 145.50.`)
    .refine((value) => !value || (pesosToCentavos(value) ?? 0) <= MAX_CENTAVOS, `${label} can be at most ₱100,000.`);

const optionalCode = z.string().trim().max(64, "Keep it under 64 characters.");

// `variantId`, not `id`: useFieldArray keeps its own `id` key on each row.
const variantSchema = z.object({
  variantId: z.string().optional(),
  name: z.string().trim().min(1, "Name the variant, like 16oz or Black / M.").max(60, "Keep it under 60 characters."),
  unitId: z.string().min(1, "Choose a unit."),
  price: money("Price", true),
  cost: money("Cost", false),
  sku: optionalCode,
  barcode: optionalCode,
  trackStock: z.boolean(),
  initialStock: z.string().trim(),
  lowStockThreshold: z.string().trim(),
});

/** Quantities are checked against each variant's unit, so the schema needs the unit list. */
export function makeProductSchema(units: Unit[]) {
  return z
    .object({
      name: z.string().trim().min(1, "Name is required.").max(120, "Keep it under 120 characters."),
      description: z.string().trim().max(500, "Keep it under 500 characters."),
      categoryId: z.string(),
      // The File id is what's saved; the URL only shows the current photo.
      imageFileId: z.string().nullable(),
      imageUrl: z.string().nullable(),
      variants: z.array(variantSchema).min(1, "Add at least one variant."),
      // The modifier groups offered at the register, in the order they're asked.
      modifierGroupIds: z.array(z.string()),
    })
    .superRefine((values, ctx) => {
      const names = new Set<string>();
      values.variants.forEach((variant, index) => {
        const key = variant.name.trim().toLowerCase();
        if (key && names.has(key)) {
          ctx.addIssue({ code: "custom", path: ["variants", index, "name"], message: "Each variant needs its own name." });
        }
        names.add(key);

        const unit = units.find((u) => u.id === variant.unitId);
        if (!unit || !variant.trackStock) return;
        for (const field of ["initialStock", "lowStockThreshold"] as const) {
          const value = variant[field];
          if (!value) continue;
          const message = quantityError(value, unit);
          if (message) ctx.addIssue({ code: "custom", path: ["variants", index, field], message });
        }
      });
    });
}

export type ProductFormValues = z.infer<ReturnType<typeof makeProductSchema>>;
export type VariantFormValues = ProductFormValues["variants"][number];

export const UNCATEGORIZED = "none";

/** The unit a new variant starts with: pieces, or the first unit if there's no "pc". */
export function defaultUnitId(units: Unit[]): string {
  return units.find((u) => u.symbol === "pc")?.id ?? units[0]?.id ?? "";
}

/** `lowStockThreshold`: what new items start with (the store's default, Settings). */
export function emptyVariant(unitId: string, name = "Regular", lowStockThreshold = ""): VariantFormValues {
  return {
    name,
    unitId,
    price: "",
    cost: "",
    sku: "",
    barcode: "",
    trackStock: true,
    initialStock: "",
    lowStockThreshold,
  };
}

export function emptyProductForm(unitId: string, lowStockThreshold = ""): ProductFormValues {
  return {
    name: "",
    description: "",
    categoryId: UNCATEGORIZED,
    imageFileId: null,
    imageUrl: null,
    variants: [emptyVariant(unitId, "Regular", lowStockThreshold)],
    modifierGroupIds: [],
  };
}

export function productToForm(product: Product): ProductFormValues {
  return {
    name: product.name,
    description: product.description ?? "",
    categoryId: product.category?.id ?? UNCATEGORIZED,
    imageFileId: product.imageFileId,
    imageUrl: product.imageUrl,
    variants: product.variants
      .filter((v) => v.status === "ACTIVE")
      .map((v) => ({
        variantId: v.id,
        name: v.name,
        unitId: v.unit.id,
        price: centavosToPesos(v.price),
        cost: centavosToPesos(v.cost),
        sku: v.sku ?? "",
        barcode: v.barcode ?? "",
        trackStock: v.trackStock,
        initialStock: "",
        lowStockThreshold: v.stock?.lowStockThreshold ?? "",
      })),
    modifierGroupIds: (product.modifierGroups ?? []).map((g) => g.id),
  };
}

export function formToInput(values: ProductFormValues): ProductInput {
  const blankToNull = (value: string) => (value.trim() ? value.trim() : null);
  return {
    name: values.name.trim(),
    description: blankToNull(values.description),
    categoryId: values.categoryId === UNCATEGORIZED ? null : values.categoryId,
    imageFileId: values.imageFileId,
    variants: values.variants.map((v) => ({
      id: v.variantId,
      name: v.name.trim(),
      unitId: v.unitId,
      sku: blankToNull(v.sku),
      barcode: blankToNull(v.barcode),
      price: pesosToCentavos(v.price) ?? 0,
      cost: pesosToCentavos(v.cost),
      trackStock: v.trackStock,
      initialStock: v.trackStock ? blankToNull(v.initialStock) : null,
      lowStockThreshold: v.trackStock ? blankToNull(v.lowStockThreshold) : null,
    })),
    modifierGroupIds: values.modifierGroupIds,
  };
}
