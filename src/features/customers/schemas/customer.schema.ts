import { z } from "zod";
import type { Customer, CustomerInput } from "../types";

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100, "Name is too long."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .regex(/^(\+?[\d\s().-]+)?$/, "Digits, spaces and dashes only."),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  address: z.string().trim().max(200, "Address is too long."),
  tin: z.string().trim().max(30, "TIN is too long."),
  notes: z.string().trim().max(500, "Notes are too long."),
});
export type CustomerFormValues = z.infer<typeof customerSchema>;

export const emptyCustomerForm: CustomerFormValues = {
  name: "",
  phone: "",
  email: "",
  address: "",
  tin: "",
  notes: "",
};

export function customerToForm(c: Customer): CustomerFormValues {
  return {
    name: c.name,
    phone: c.phone ?? "",
    email: c.email ?? "",
    address: c.address ?? "",
    tin: c.tin ?? "",
    notes: c.notes ?? "",
  };
}

/** Blank fields go to the API as null, so clearing one clears it. */
export function formToCustomer(v: CustomerFormValues): CustomerInput {
  const orNull = (s: string) => s.trim() || null;
  return {
    name: v.name.trim(),
    phone: orNull(v.phone),
    email: orNull(v.email),
    address: orNull(v.address),
    tin: orNull(v.tin),
    notes: orNull(v.notes),
  };
}
