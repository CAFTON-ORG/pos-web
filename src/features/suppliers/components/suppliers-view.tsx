"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { RecordsToolbar } from "@/components/shared/records/records-toolbar";
import { useRecordFilters, type RecordSort } from "@/components/shared/records/use-record-filters";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { supplierHooks } from "../hooks/use-suppliers";
import { termsLabel, type Supplier } from "../types";
import { SupplierSheet } from "./supplier-sheet";

const SORTS: RecordSort[] = [
  { value: "name", label: "Name A–Z", sort: "name", dir: "asc" },
  { value: "newest", label: "Newest first", sort: "created", dir: "desc" },
];

const columns: RecordColumn<Supplier>[] = [
  {
    key: "name",
    header: "Supplier",
    cell: (s) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{s.name}</span>
        {s.code && <span className="truncate font-mono text-xs text-muted-foreground">{s.code}</span>}
      </div>
    ),
  },
  {
    key: "contact",
    header: "Contact",
    cell: (s) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate">{s.contactName ?? <span className="text-muted-foreground">—</span>}</span>
        {(s.phone || s.email) && <span className="truncate text-xs text-muted-foreground">{s.phone ?? s.email}</span>}
      </div>
    ),
  },
  {
    key: "terms",
    header: "Terms",
    cell: (s) => termsLabel(s.paymentTermsDays) ?? <span className="text-muted-foreground">—</span>,
  },
  {
    key: "added",
    header: "Added",
    numeric: true,
    cell: (s) => <span className="text-muted-foreground">{new Date(s.createdAt).toLocaleDateString()}</span>,
  },
];

/**
 * Who the store buys from (Management → Suppliers). Needs PURCHASING_VIEW;
 * adding, editing and archiving need PURCHASING_MANAGE. Search, Active /
 * Archived, sort, the page and the open supplier live in the URL.
 */
export function SuppliersView() {
  const router = useRouter();
  const { data: me } = useMe();
  const canView = !!me?.permissions.includes("PURCHASING_VIEW");
  const canManage = !!me?.permissions.includes("PURCHASING_MANAGE");
  const f = useRecordFilters({ openKey: "supplier", sorts: SORTS });
  const list = supplierHooks.useList(f.api, canView);
  const { open } = f;
  const closeSheet = useCallback(() => open(null), [open]);

  useEffect(() => {
    if (me && !canView) router.replace(ROUTES.dashboard);
  }, [me, canView, router]);
  if (!canView) return null;

  const addButton = canManage && (
    <Button onClick={() => f.open("new")}>
      <Plus data-icon="inline-start" /> Add supplier
    </Button>
  );

  return (
    <Stagger className="flex flex-col gap-5">
      <StaggerItem>
        <PageHeader
          title="Suppliers"
          description="Who you buy from, how to reach them, and their payment terms."
          action={addButton}
        />
      </StaggerItem>

      <StaggerItem>
        <RecordsToolbar
          searchText={f.search.text}
          onSearchText={f.search.setText}
          searchPlaceholder="Search name, code or contact"
          searchLabel="Search suppliers"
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
          noun="suppliers"
          filtered={f.activeCount > 0}
          search={f.api.search ?? ""}
          onClear={f.clearFilters}
          page={f.page}
          pageSize={f.pageSize}
          onPage={f.setPage}
          onPageSize={f.setPageSize}
          hrefForPage={(p) => f.hrefWith({ page: p > 1 ? String(p) : null, supplier: null })}
          empty={
            <RecordsEmpty
              icon={<Truck />}
              title="No suppliers yet"
              description="Add the companies you buy stock from. Purchase orders and deliveries will be recorded against them."
              action={addButton}
            />
          }
        >
          {(rows) => (
            <RecordsList
              rows={rows}
              columns={columns}
              grid="lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_9rem_7rem]"
              hrefFor={(id) => f.hrefWith({ supplier: id })}
              openId={f.openId}
              label={(s) => `${s.name}${s.contactName ? `, contact ${s.contactName}` : ""}`}
              muted={(s) => s.status === "ARCHIVED"}
              card={(s) => (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{s.name}</span>
                    {s.code && (
                      <Badge variant="outline" className="font-mono">
                        {s.code}
                      </Badge>
                    )}
                  </div>
                  <span className="truncate text-xs text-muted-foreground">
                    {[s.contactName, s.phone ?? s.email, termsLabel(s.paymentTermsDays)].filter(Boolean).join(" · ") ||
                      "No contact details"}
                  </span>
                </div>
              )}
            />
          )}
        </RecordsResults>
      </StaggerItem>

      <SupplierSheet id={f.openId} canManage={canManage} onClose={closeSheet} onCreated={open} />
    </Stagger>
  );
}
