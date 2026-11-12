"use client";

import { createRecordHooks } from "@/lib/records";
import { customersService } from "../services/customers.service";
import type { Customer, CustomerInput, ListCustomersParams } from "../types";

export const customerHooks = createRecordHooks<Customer, ListCustomersParams, CustomerInput, Partial<CustomerInput>>(
  "customers",
  customersService,
);
