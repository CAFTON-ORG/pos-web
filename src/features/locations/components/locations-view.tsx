"use client";

import { useCallback } from "react";
import { MapPinPlus, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { RecordsToolbar } from "@/components/shared/records/records-toolbar";
import { useRecordFilters, type RecordSort } from "@/components/shared/records/use-record-filters";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { formatCentavos } from "@/features/products/lib/format";
import { locationHooks } from "../hooks/use-locations";
import { typeLabel, type StockLocation } from "../types";
import { LocationSheet } from "./location-sheet";

// The API lists the default first, then by name.
const SORTS: RecordSort[] = [{ value: "default", label: "Default first", sort: "default", dir: "asc" }];

const dash = <span className="text-muted-foreground">—</span>;

const columns: RecordColumn<StockLocation>[] = [
  {
    key: "name",
    header: "Location",
    cell: (l) => (
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate font-medium">{l.name}</span>
        {l.code && <span className="font-mono text-xs text-muted-foreground">{l.code}</span>}
        {l.isDefault && <Badge>Default</Badge>}
      </div>
    ),
  },
  { key: "type", header: "Type", cell: (l) => <Badge variant="outline">{typeLabel(l.type)}</Badge> },
  { key: "address", header: "Address", cell: (l) => <span className="truncate">{l.address ?? dash}</span> },
  { key: "staff", header: "Staff", numeric: true, cell: (l) => l.staffCount ?? 0 },
  { key: "items", header: "Items in stock", numeric: true, cell: (l) => l.stockedItems ?? 0 },
  {
    key: "value",
    header: "Stock value",
    numeric: true,
    cell: (l) => (l.stockValue === undefined ? dash : formatCentavos(l.stockValue)),
  },
];

/**
 * Admin-only: the stores and warehouses stock is kept in (Management → Stores /
 * Warehouses). Add one, make it the default, archive it once it's empty.
 * Locations also feed the sidebar's location switcher.
 */
export function LocationsView() {
  const { allowed } = useRequireRole("ADMIN");
  const f = useRecordFilters({ openKey: "location", sorts: SORTS });
  const list = locationHooks.useList(
    { search: f.api.search, status: f.api.status, page: f.page, pageSize: f.pageSize },
    allowed,
  );
  const { open } = f;
  const closeSheet = useCallback(() => open(null), [open]);

  if (!allowed) return null;

  const addButton = (
    <Button onClick={() => f.open("new")}>
      <MapPinPlus data-icon="inline-start" /> Add location
    </Button>
  );

  return (
    <Stagger className="flex flex-col gap-5">
      <StaggerItem>
        <PageHeader
          title="Stores & Warehouses"
          description="Where your stock is kept, and which location sales go to by default."
          action={addButton}
        />
      </StaggerItem>

      <StaggerItem>
        <RecordsToolbar
          searchText={f.search.text}
          onSearchText={f.search.setText}
          searchPlaceholder="Search name, code or address"
          searchLabel="Search locations"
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
          noun="locations"
          filtered={f.activeCount > 0}
          search={f.api.search ?? ""}
          onClear={f.clearFilters}
          page={f.page}
          pageSize={f.pageSize}
          onPage={f.setPage}
          onPageSize={f.setPageSize}
          hrefForPage={(p) => f.hrefWith({ page: p > 1 ? String(p) : null, location: null })}
          empty={
            <RecordsEmpty
              icon={<Store />}
              title="No locations"
              description="Run the seed script to create the main store, then add warehouses or branches here."
              action={addButton}
            />
          }
        >
          {(rows) => (
            <RecordsList
              rows={rows}
              columns={columns}
              grid="lg:grid-cols-[minmax(0,1.6fr)_6.5rem_minmax(0,1.4fr)_4rem_7rem_8rem]"
              hrefFor={(id) => f.hrefWith({ location: id })}
              openId={f.openId}
              label={(l) => `${l.name}, ${typeLabel(l.type)}${l.isDefault ? ", default" : ""}`}
              muted={(l) => l.status === "ARCHIVED"}
              card={(l) => (
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium">{l.name}</span>
                    <Badge variant="outline">{typeLabel(l.type)}</Badge>
                    {l.isDefault && <Badge>Default</Badge>}
                  </div>
                  <span className="truncate text-xs text-muted-foreground">
                    {[
                      l.address,
                      `${l.stockedItems ?? 0} items in stock`,
                      l.stockValue !== undefined && formatCentavos(l.stockValue),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              )}
            />
          )}
        </RecordsResults>
      </StaggerItem>

      <LocationSheet id={f.openId} onClose={closeSheet} onCreated={open} />
    </Stagger>
  );
}
