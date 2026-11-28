import { z } from "zod";

const optionalText = (max: number, message: string) => z.string().trim().max(max, message);

/** Creating a business (pos-web#173). Only the name is required; the rest is editable later in Settings. */
export const newBusinessSchema = z.object({
  name: z.string().trim().min(1, "Give your business a name.").max(100, "Keep the name under 100 characters."),
  kind: z.enum(["CAFE", "RETAIL", "OTHER"]),
  sampleCategories: z.boolean(),
  locationName: z.string().trim().min(1, "Name your first store.").max(100, "Keep the name under 100 characters."),
  address: optionalText(300, "Keep the address under 300 characters."),
  phone: optionalText(40, "Keep the phone number under 40 characters."),
  vatRegistered: z.boolean(),
  tin: optionalText(40, "Keep the TIN under 40 characters."),
});
export type NewBusinessFormInput = z.infer<typeof newBusinessSchema>;

/** Renaming the business (Settings → Business). */
export const businessNameSchema = z.object({
  name: z.string().trim().min(1, "Give your business a name.").max(100, "Keep the name under 100 characters."),
});
export type BusinessNameInput = z.infer<typeof businessNameSchema>;
