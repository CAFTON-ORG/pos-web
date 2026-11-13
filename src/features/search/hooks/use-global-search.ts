"use client";

import { useQuery } from "@tanstack/react-query";
import { Contact, Package, ReceiptText, Truck, UserRound, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { searchNav } from "@/components/layout/nav-model";
import { useActiveNav } from "@/components/layout/use-active-nav";
import { useMe } from "@/features/auth/hooks/use-me";
import type { Permission } from "@/features/auth/types";
import { useSession } from "@/features/auth/hooks/use-session";
import { customersService } from "@/features/customers/services/customers.service";
import { employeesService } from "@/features/employees/services/employees.service";
import { formatCentavos } from "@/features/products/lib/format";
import { productsService } from "@/features/products/services/products.service";
import { salesService } from "@/features/register/services/sales.service";
import { suppliersService } from "@/features/suppliers/services/suppliers.service";
import { categoriesFor } from "@/features/settings/lib/categories";
import { useSettingsModal } from "@/features/settings/hooks/use-settings-modal";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";

export type SearchResult = { key: string; label: string; hint?: string; href: string; icon: LucideIcon };
export type SearchGroup = { label: string; results: SearchResult[] };

/** How many of each kind the dropdown shows. */
const EACH = 5;

/**
 * The header's search: pages from the nav, Settings' categories (a modal, not a
 * page, so not in the nav), then products, customers,
 * suppliers, employees and a receipt by its number. Each kind is asked only of
 * people who can see it, and searched with the API's own search (live data,
 * never a local copy). Typing is debounced; groups fill in as they answer.
 * Purchase orders join with the Purchasing module.
 */
export function useGlobalSearch(text: string) {
  const { data: session } = useSession();
  const { data: me } = useMe();
  const { sections } = useActiveNav();
  const settingsModal = useSettingsModal();
  const query = useDebouncedValue(text.trim(), 250);
  const token = session?.accessToken ?? "";
  const on = !!session && query.length >= 2;
  const can = (p: Permission) => !!me?.permissions.includes(p);

  const products = useQuery({
    queryKey: ["global-search", "products", query],
    queryFn: () => productsService.list(token, { page: 1, pageSize: EACH, search: query, status: "ACTIVE" }),
    enabled: on,
    staleTime: 30_000,
  });
  const customers = useQuery({
    queryKey: ["global-search", "customers", query],
    queryFn: () => customersService.list(token, { pageSize: EACH, search: query }),
    enabled: on && can("CUSTOMERS_MANAGE"),
    staleTime: 30_000,
  });
  const suppliers = useQuery({
    queryKey: ["global-search", "suppliers", query],
    queryFn: () => suppliersService.list(token, { pageSize: EACH, search: query }),
    enabled: on && can("PURCHASING_VIEW"),
    staleTime: 30_000,
  });
  const employees = useQuery({
    queryKey: ["global-search", "employees", query],
    queryFn: () => employeesService.list(token, { pageSize: EACH, search: query }),
    enabled: on && me?.role === "ADMIN",
    staleTime: 30_000,
  });
  // "1042" or "#1042": that receipt (employees find only their own).
  const receiptNo = /^#?\d{1,9}$/.test(query) ? query.replace("#", "") : null;
  const receipt = useQuery({
    queryKey: ["global-search", "receipt", receiptNo],
    queryFn: async () => {
      try {
        return await salesService.getByReceiptNo(token, receiptNo!);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: !!session && !!receiptNo,
    staleTime: 30_000,
  });

  const groups: SearchGroup[] = [];
  const pages = searchNav(sections, query).slice(0, EACH);
  if (query && pages.length) {
    groups.push({
      label: "Pages",
      results: pages.map((hit) => ({
        key: `page:${hit.link.href}`,
        label: hit.link.label,
        hint: hit.group?.label ?? hit.section.label,
        href: hit.link.href,
        icon: hit.link.icon,
      })),
    });
  }
  // "settings" finds them all; otherwise a category by its name, group or what it's for.
  const needle = query.toLowerCase();
  const settings =
    needle.length >= 2
      ? categoriesFor(me?.role === "ADMIN").filter(
          (c) =>
            "settings".startsWith(needle) ||
            needle.startsWith("setting") ||
            `${c.label} ${c.description}`.toLowerCase().includes(needle),
        )
      : [];
  if (settings.length) {
    groups.push({
      label: "Settings",
      results: settings.slice(0, EACH).map((c) => ({
        key: `settings:${c.id}`,
        label: c.label,
        hint: "Settings",
        href: settingsModal.hrefWith(c.id),
        icon: c.icon,
      })),
    });
  }
  if (receipt.data) {
    groups.push({
      label: "Receipts",
      results: [
        {
          key: `sale:${receipt.data.id}`,
          label: `Receipt #${receipt.data.receiptNo}`,
          hint: formatCentavos(receipt.data.total),
          href: `${ROUTES.sales}?sale=${receipt.data.id}`,
          icon: ReceiptText,
        },
      ],
    });
  }
  if (products.data?.items.length) {
    groups.push({
      label: "Products",
      results: products.data.items.map((p) => ({
        key: `product:${p.id}`,
        label: p.name,
        hint: p.category?.name,
        href: `${ROUTES.products}?q=${encodeURIComponent(p.name)}`,
        icon: Package,
      })),
    });
  }
  if (customers.data?.items.length) {
    groups.push({
      label: "Customers",
      results: customers.data.items.map((c) => ({
        key: `customer:${c.id}`,
        label: c.name,
        hint: c.phone ?? c.email ?? undefined,
        href: `${ROUTES.customers}?customer=${c.id}`,
        icon: Contact,
      })),
    });
  }
  if (suppliers.data?.items.length) {
    groups.push({
      label: "Suppliers",
      results: suppliers.data.items.map((s) => ({
        key: `supplier:${s.id}`,
        label: s.name,
        hint: s.contactName ?? undefined,
        href: `${ROUTES.suppliers}?supplier=${s.id}`,
        icon: Truck,
      })),
    });
  }
  if (employees.data?.items.length) {
    groups.push({
      label: "Employees",
      results: employees.data.items.map((e) => ({
        key: `employee:${e.id}`,
        label: e.name,
        hint: e.email,
        href: `${ROUTES.employees}?employee=${e.id}`,
        icon: UserRound,
      })),
    });
  }

  const loading = [products, customers, suppliers, employees, receipt].some((q) => q.isFetching);
  return { query, groups, loading, ready: query.length >= 2 || pages.length > 0 };
}
