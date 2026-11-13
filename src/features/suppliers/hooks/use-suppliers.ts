"use client";

import { createRecordHooks } from "@/lib/records";
import { suppliersService } from "../services/suppliers.service";
import type { ListSuppliersParams, Supplier, SupplierInput } from "../types";

export const supplierHooks = createRecordHooks<Supplier, ListSuppliersParams, SupplierInput, Partial<SupplierInput>>(
  "suppliers",
  suppliersService,
);
