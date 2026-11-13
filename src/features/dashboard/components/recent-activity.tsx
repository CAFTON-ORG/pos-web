"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, Plus, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/constants/routes";
import { formatCount, formatPeso } from "@/features/analytics/lib/format";
import { useMe } from "@/features/auth/hooks/use-me";
import { formatCentavos } from "@/features/products/lib/format";
import { OrderStatusBadge } from "@/features/purchasing/components/purchasing-ui";
import { formatReceiptNo } from "@/features/register/types";
import { SaleSheet } from "@/features/sales/components/sale-sheet";
import { StatusBadge } from "@/features/sales/components/sales-list";
import { salesListHref } from "../lib/period";
import type { Overview } from "../types";

/** "View all" in a card's corner. */
function ViewAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
    >
      View all
      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}

function EmptyCard({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Empty className="border border-dashed p-6">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

/**
 * The five latest sales in the period (employees: their own). The receipt
 * number opens the sale in a sheet, right here; "View all" opens the Sales
 * list on the same days.
 */
export function RecentSales({ overview, phrase }: { overview: Overview; phrase: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const sales = overview.recentSales;
  const store = overview.scope === "store";
  const oneDay = overview.window.days === 1;
  const time = (iso: string) =>
    new Date(iso).toLocaleString(
      "en-PH",
      oneDay ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" },
    );

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Recent sales</CardTitle>
        <CardDescription>
          {store ? "The latest sales at every register" : "The latest sales you rang up"}.
        </CardDescription>
        <CardAction>
          <ViewAll href={salesListHref(overview.window)} label="View all sales in this period" />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {sales.length === 0 ? (
          <EmptyCard
            icon={<ReceiptText />}
            title={`No sales ${phrase}`}
            description="Sales show up here as soon as they're rung up."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt</TableHead>
                  <TableHead>{oneDay ? "Time" : "When"}</TableHead>
                  {store && <TableHead className="hidden sm:table-cell">Cashier</TableHead>}
                  <TableHead className="hidden text-right md:table-cell">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((sale) => (
                  <TableRow key={sale.id} className="cursor-pointer" onClick={() => setOpenId(sale.id)}>
                    <TableCell>
                      <Button
                        variant="link"
                        className="h-auto p-0 font-medium tabular-nums"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenId(sale.id);
                        }}
                        aria-label={`Open receipt ${formatReceiptNo(sale.receiptNo)}, ${formatCentavos(sale.total)}`}
                      >
                        #{formatReceiptNo(sale.receiptNo)}
                      </Button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{time(sale.createdAt)}</TableCell>
                    {store && <TableCell className="hidden sm:table-cell">{sale.cashier.name}</TableCell>}
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {formatCount(sale.itemCount)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCentavos(sale.total)}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <StatusBadge status={sale.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <SaleSheet id={openId} siblings={sales.map((s) => s.id)} onNavigate={setOpenId} />
    </Card>
  );
}

/**
 * The five latest purchase orders dated in the period, at the locations the
 * viewer works at. Only rendered with PURCHASING_VIEW (pos-api leaves the
 * list out otherwise). A PO number opens it on the Purchase Orders page.
 */
export function RecentPurchaseOrders({ overview, phrase }: { overview: Overview; phrase: string }) {
  const { data: me } = useMe();
  const orders = overview.recentPurchaseOrders ?? [];
  const canCreate = !!me?.permissions.includes("PURCHASING_MANAGE");
  const showTotal = orders.some((o) => o.total !== undefined);
  const orderHref = (id: string) => `${ROUTES.purchaseOrders}?order=${id}`;

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Recent purchase orders</CardTitle>
        <CardDescription>The latest orders to suppliers, and how much has arrived.</CardDescription>
        <CardAction>
          <ViewAll href={ROUTES.purchaseOrders} label="View all purchase orders" />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {orders.length === 0 ? (
          <EmptyCard
            icon={<ClipboardList />}
            title={`No purchase orders ${phrase}`}
            description={
              canCreate ? "Order stock from a supplier and it shows up here." : "Orders to suppliers show up here."
            }
            action={
              canCreate && (
                <Button variant="outline" render={<Link href={orderHref("new")} />} nativeButton={false}>
                  <Plus data-icon="inline-start" />
                  Create one
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead className="hidden sm:table-cell">Supplier</TableHead>
                  <TableHead>Status</TableHead>
                  {showTotal && <TableHead className="hidden text-right md:table-cell">Total</TableHead>}
                  <TableHead className="w-28">Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <Link
                        href={orderHref(o.id)}
                        className="rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
                      >
                        {o.label}
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground sm:hidden">{o.supplier.name}</span>
                    </TableCell>
                    <TableCell className="hidden max-w-40 truncate sm:table-cell">{o.supplier.name}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                    {showTotal && (
                      <TableCell className="hidden text-right tabular-nums md:table-cell">
                        {o.total === undefined ? "—" : formatPeso(o.total)}
                      </TableCell>
                    )}
                    <TableCell>
                      <Progress value={o.percentReceived} aria-label={`${o.label}: ${o.percentReceived}% received`}>
                        <span className="text-xs text-muted-foreground tabular-nums">{o.percentReceived}%</span>
                      </Progress>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
