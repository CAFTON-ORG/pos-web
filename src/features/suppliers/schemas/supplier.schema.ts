import { z } from "zod";
import type { Supplier, SupplierInput } from "../types";

const optional = (max: number, tooLong: string) => z.string().trim().max(max, tooLong);

export const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100, "Name is too long."),
  code: z
    .string()
    .trim()
    .max(12, "Keep the code to 12 characters.")
    .regex(/^[A-Za-z0-9-]*$/, "Letters, numbers and dashes only."),
  contactName: optional(100, "Name is too long."),
  phone: optional(40, "Phone number is too long."),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  address: optional(200, "Address is too long."),
  tin: optional(30, "TIN is too long."),
  // Typed as text so the field can be blank; whole days, 0–365.
  paymentTermsDays: z
    .string()
    .trim()
    .regex(/^\d{0,3}$/, "Whole days, like 30.")
    .refine((v) => v === "" || Number(v) <= 365, "At most 365 days."),
  notes: optional(500, "Notes are too long."),
});
export type SupplierFormValues = z.infer<typeof supplierSchema>;

export const emptySupplierForm: SupplierFormValues = {
  name: "",
  code: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  tin: "",
  paymentTermsDays: "",
  notes: "",
};

export function supplierToForm(s: Supplier): SupplierFormValues {
  return {
    name: s.name,
    code: s.code ?? "",
    contactName: s.contactName ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    tin: s.tin ?? "",
    paymentTermsDays: s.paymentTermsDays === null ? "" : String(s.paymentTermsDays),
    notes: s.notes ?? "",
  };
}

/** Blank fields go to the API as null, so clearing one clears it. */
export function formToSupplier(v: SupplierFormValues): SupplierInput {
  const orNull = (s: string) => s.trim() || null;
  return {
    name: v.name.trim(),
    code: orNull(v.code),
    contactName: orNull(v.contactName),
    phone: orNull(v.phone),
    email: orNull(v.email),
    address: orNull(v.address),
    tin: orNull(v.tin),
    paymentTermsDays: v.paymentTermsDays === "" ? null : Number(v.paymentTermsDays),
    notes: orNull(v.notes),
  };
}
