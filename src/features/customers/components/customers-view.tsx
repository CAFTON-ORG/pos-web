"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Contact, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { RecordsToolbar } from "@/components/shared/records/records-toolbar";
import { useRecordFilters, type RecordSort } from "@/components/shared/records/use-record-filters";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { formatCentavos } from "@/features/products/lib/format";
import { customerHooks } from "../hooks/use-customers";
import type { Customer } from "../types";
import { CustomerSheet } from "./customer-sheet";

const SORTS: RecordSort[] = [
  { value: "name", label: "Name A–Z", sort: "name", dir: "asc" },
  { value: "newest", label: "Newest first", sort: "created", dir: "desc" },
];

const dash = <span className="text-muted-foreground">—</span>;
const lastPurchase = (c: Customer) => (c.lastPurchaseAt ? new Date(c.lastPurchaseAt).toLocaleDateString() : null);

const columns: RecordColumn<Customer>[] = [
  { key: "name", header: "Customer", cell: (c) => <span className="truncate font-medium">{c.name}</span> },
  {
    key: "contact",
    header: "Contact",
    cell: (c) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate tabular-nums">{c.phone ?? (c.email ? null : dash)}</span>
        {c.email && <span className="truncate text-xs text-muted-foreground">{c.email}</span>}
      </div>
    ),
  },
  { key: "visits", header: "Visits", numeric: true, cell: (c) => c.visits ?? 0 },
  { key: "spent", header: "Spent", numeric: true, cell: (c) => formatCentavos(c.spent ?? 0) },
  { key: "last", header: "Last purchase", numeric: true, cell: (c) => lastPurchase(c) ?? dash },
];

/**
 * Who buys from the store (Management → Customers), for people with
 * CUSTOMERS_MANAGE: find one, see how often they buy and what they spend,
 * add, edit and archive. Cashiers look customers up from the Register instead.
 */
export function CustomersView() {
  const router = useRouter();
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes("CUSTOMERS_MANAGE");
  const f = useRecordFilters({ openKey: "customer", sorts: SORTS });
  const list = customerHooks.useList(f.api, canManage);
  const { open } = f;
  const closeSheet = useCallback(() => open(null), [open]);

  useEffect(() => {
    if (me && !canManage) router.replace(ROUTES.dashboard);
  }, [me, canManage, router]);
  if (!canManage) return null;

  const addButton = (
    <Button onClick={() => f.open("new")}>
      <UserPlus data-icon="inline-start" /> Add customer
    </Button>
  );

  return (
    <Stagger className="flex flex-col gap-5">
      <StaggerItem>
        <PageHeader title="Customers" description="Who buys from you, how often, and how much." action={addButton} />
      </StaggerItem>

      <StaggerItem>
        <RecordsToolbar
          searchText={f.search.text}
          onSearchText={f.search.setText}
          searchPlaceholder="Search name, phone or email"
          searchLabel="Search customers"
          status={f.status}
          onStatus={f.setStatus}
          sorts={SORTS}
          sort={f.sort.value}
          onSort={f.setSort}
          activeCount={f.activeCount}
          onClear={f.clearFilters}
        />
      </StaggerItem>

      <StaggerItem>
        <RecordsResults
          query={list}
          noun="customers"
          filtered={f.activeCount > 0}
          search={f.api.search ?? ""}
          onClear={f.clearFilters}
          page={f.page}
          pageSize={f.pageSize}
          onPage={f.setPage}
          onPageSize={f.setPageSize}
          hrefForPage={(p) => f.hrefWith({ page: p > 1 ? String(p) : null, customer: null })}
          empty={
            <RecordsEmpty
              icon={<Contact />}
              title="No customers yet"
              description="Add regulars here, or let cashiers add them at the Register as they buy, so every sale is credited to them."
              action={addButton}
            />
          }
        >
          {(rows) => (
            <RecordsList
              rows={rows}
              columns={columns}
              grid="lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_5rem_8rem_8rem]"
              hrefFor={(id) => f.hrefWith({ customer: id })}
              openId={f.openId}
              label={(c) => `${c.name}, ${c.visits ?? 0} visits`}
              muted={(c) => c.status === "ARCHIVED"}
              card={(c) => (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5 text-sm tabular-nums">
                    <span>{formatCentavos(c.spent ?? 0)}</span>
                    <span className="text-xs text-muted-foreground">
                      {c.visits ?? 0} {c.visits === 1 ? "visit" : "visits"}
                    </span>
                  </div>
                </div>
              )}
            />
          )}
        </RecordsResults>
      </StaggerItem>

      <CustomerSheet id={f.openId} onClose={closeSheet} onCreated={open} />
    </Stagger>
  );
}
