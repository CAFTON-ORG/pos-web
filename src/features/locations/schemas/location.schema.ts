import { z } from "zod";
import type { LocationInput, StockLocation } from "../types";

export const locationSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(60, "Name is too long."),
  code: z
    .string()
    .trim()
    .max(12, "Keep the code to 12 characters.")
    .regex(/^[A-Za-z0-9-]*$/, "Letters, numbers and dashes only."),
  type: z.enum(["STORE", "WAREHOUSE"], { error: "Choose store or warehouse." }),
  address: z.string().trim().max(200, "Address is too long."),
  phone: z.string().trim().max(40, "Phone number is too long."),
});
export type LocationFormValues = z.infer<typeof locationSchema>;

export const emptyLocationForm: LocationFormValues = { name: "", code: "", type: "STORE", address: "", phone: "" };

export function locationToForm(l: StockLocation): LocationFormValues {
  return { name: l.name, code: l.code ?? "", type: l.type, address: l.address ?? "", phone: l.phone ?? "" };
}

export function formToLocation(v: LocationFormValues): LocationInput {
  const orNull = (s: string) => s.trim() || null;
  return {
    name: v.name.trim(),
    code: orNull(v.code),
    type: v.type,
    address: orNull(v.address),
    phone: orNull(v.phone),
  };
}
