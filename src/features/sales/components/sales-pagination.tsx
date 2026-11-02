"use client";

import type { ComponentProps } from "react";
import { ListPagination } from "@/components/shared/list-pagination";
import { PAGE_SIZES } from "../lib/filters";

/** The shared list pagination, with the Sales page sizes. */
export function SalesPagination(props: Omit<ComponentProps<typeof ListPagination>, "pageSizes" | "sizeLabel">) {
  return <ListPagination {...props} pageSizes={PAGE_SIZES} sizeLabel="Sales per page" />;
}
