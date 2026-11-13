"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowRight, Forklift, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { RecordsList, type RecordColumn } from "@/components/shared/records/records-list";
import { RecordsEmpty, RecordsResults } from "@/components/shared/records/records-results";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { useRequirePermission } from "@/features/auth/hooks/use-require-permission";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { pageFrom, pick, useUrlState } from "@/hooks/use-url-state";
import { useTransfers } from "../hooks/use-inventory";
import { TRANSFER_STATUS_LABELS, type StockTransfer, type TransferStatus } from "../types";
import { StatusBadge, TransferSheet } from "./transfer-sheet";

const ALL = "ALL";
const STATUSES = Object.keys(TRANSFER_STATUS_LABELS) as TransferStatus[];
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : "—");

const columns: RecordColumn<StockTransfer>[] = [
  { key: "number", header: "Transfer", cell: (t) => <span className="font-mono font-medium">{t.label}</span> },
  {
    key: "route",
    header: "From → to",
    cell: (t) => (
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate">{t.from.name}</span>
        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{t.to.name}</span>
      </span>
    ),
  },
  { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
  { key: "items", header: "Items", numeric: true, cell: (t) => t.items.length },
  { key: "created", header: "Drafted", numeric: true, cell: (t) => date(t.createdAt) },
  { key: "dispatched", header: "Dispatched", numeric: true, cell: (t) => date(t.dispatchedAt) },
];

/**
 * Storage / Inventory → Stock Transfers: stock sent between stores and
 * warehouses, from draft to received. Needs INVENTORY_TRANSFER, and a second
 * location to send to. Status, page and the open transfer live in the URL.
 */
export function TransfersView() {
  const { allowed } = useRequirePermission("INVENTORY_TRANSFER");
  const { data: me } = useMe();
  const { data: locations, isLoading: loadingLocations } = useMyLocations();
  const { get, update } = useUrlState();
  const status = pick(get("status"), [ALL, ...STATUSES], ALL);
  const page = pageFrom(get("page"));
  const openId = get("transfer");
  const list = useTransfers({ page, status: status === ALL ? undefined : (status as TransferStatus) }, allowed);

  const open = useCallback((id: string | null) => update({ transfer: id }, { push: !!id }), [update]);
  const closeSheet = useCallback(() => open(null), [open]);
  if (!allowed) return null;

  const canSend = (locations?.length ?? 0) > 1;
  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams();
    if (status !== ALL) next.set("status", status);
    if (page > 1) next.set("page", String(page));
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    return `?${next.toString()}`;
  };
  const statusItems = [
    { value: ALL, label: "All statuses" },
    ...STATUSES.map((s) => ({ value: s, label: TRANSFER_STATUS_LABELS[s] })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Stock Transfers"
        description="Send stock between your stores and warehouses, and record what arrived."
        action={
          canSend && (
            <Button onClick={() => open("new")}>
              <Plus data-icon="inline-start" /> New transfer
            </Button>
          )
        }
      />

      {!loadingLocations && !canSend ? (
        <RecordsEmpty
          icon={<Forklift />}
          title="You need a second location"
          description="Transfers move stock between stores and warehouses. Add another location (or ask an admin to assign you to one) first."
          action={
            me?.role === "ADMIN" && (
              <Button
                variant="outline"
                render={<Link href={`${ROUTES.locations}?location=new`} />}
                nativeButton={false}
              >
                Add a location
              </Button>
            )
          }
        />
      ) : (
        <>
          <Select
            items={statusItems}
            value={status}
            onValueChange={(v) => v && update({ status: v === ALL ? null : v, page: null })}
          >
            <SelectTrigger aria-label="Filter by status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <RecordsResults
            query={list}
            noun="transfers"
            filtered={status !== ALL}
            search=""
            onClear={() => update({ status: null, page: null })}
            page={page}
            pageSize={list.data?.pageSize ?? 20}
            onPage={(p) => update({ page: p > 1 ? p : null }, { push: true })}
            onPageSize={() => undefined}
            hrefForPage={(p) => hrefWith({ page: p > 1 ? String(p) : null })}
            empty={
              <RecordsEmpty
                icon={<Forklift />}
                title="No transfers yet"
                description="Start one to send stock from one location to another. Nothing moves until you dispatch it."
                action={
                  <Button onClick={() => open("new")}>
                    <Plus data-icon="inline-start" /> New transfer
                  </Button>
                }
              />
            }
          >
            {(rows) => (
              <RecordsList
                rows={rows}
                columns={columns}
                grid="lg:grid-cols-[8rem_minmax(0,2fr)_9rem_4rem_6rem_6rem]"
                hrefFor={(id) => hrefWith({ transfer: id })}
                openId={openId}
                label={(t) => `${t.label}, ${t.from.name} to ${t.to.name}, ${TRANSFER_STATUS_LABELS[t.status]}`}
                muted={(t) => t.status === "CANCELLED"}
                card={(t) => (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium">{t.label}</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <span className="truncate text-xs text-muted-foreground">
                      {t.from.name} → {t.to.name} · {t.items.length} {t.items.length === 1 ? "item" : "items"} ·{" "}
                      {date(t.createdAt)}
                    </span>
                  </div>
                )}
              />
            )}
          </RecordsResults>
        </>
      )}

      <TransferSheet id={openId} onClose={closeSheet} onCreated={open} />
    </div>
  );
}
