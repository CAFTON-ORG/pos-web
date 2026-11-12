"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ArchiveToggle, DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ROUTES } from "@/constants/routes";
import { formatCentavos } from "@/features/products/lib/format";
import { ApiError } from "@/lib/api/client";
import { customerHooks } from "../hooks/use-customers";
import { customerToForm, emptyCustomerForm, formToCustomer } from "../schemas/customer.schema";
import type { Customer } from "../types";
import { CustomerForm } from "./customer-form";

const FORM_ID = "customer-form";

const SALE_STATUS: Record<NonNullable<Customer["recentSales"]>[number]["status"], string> = {
  COMPLETED: "Paid",
  PARTIALLY_REFUNDED: "Part refunded",
  REFUNDED: "Refunded",
  VOIDED: "Voided",
};

/**
 * One customer, from `?customer=` (or `?customer=new`): contact details, how
 * often they buy and how much, their latest sales (admins), Edit, and
 * Archive / Restore.
 */
export function CustomerSheet({
  id,
  onClose,
  onCreated,
}: {
  id: string | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: customer, error, isLoading } = customerHooks.useOne(adding ? null : id);
  const create = customerHooks.useCreate();
  const update = customerHooks.useUpdate();
  const setArchived = customerHooks.useSetArchived();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const editing = adding || (!!customer && editingId === customer.id);

  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;
  useEffect(() => {
    if (!missing) return;
    toast.error("That customer doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditingId(null);
    setDirty(false);
    onClose();
  };
  const pending = create.isPending || update.isPending;
  const failed = create.error ?? update.error;
  const serverError = failed instanceof ApiError ? failed.message : null;

  const footer = editing ? (
    <>
      <Button
        variant="outline"
        onClick={() => {
          if (adding) close();
          else {
            setEditingId(null);
            setDirty(false);
          }
        }}
      >
        Cancel
      </Button>
      <Button type="submit" form={FORM_ID} disabled={pending || (!adding && !dirty)}>
        {pending && <Spinner data-icon="inline-start" />}
        {adding ? "Add customer" : "Save changes"}
      </Button>
    </>
  ) : customer ? (
    <>
      <ArchiveToggle
        archived={customer.status === "ARCHIVED"}
        name={customer.name}
        consequence="They won't come up in searches at the register. Their past sales keep their name."
        pending={setArchived.isPending}
        onChange={(archived) =>
          setArchived.mutate(
            { id: customer.id, archived },
            {
              onSuccess: () => toast.success(archived ? `${customer.name} archived.` : `${customer.name} restored.`),
              onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't change that. Try again."),
            },
          )
        }
      />
      <Button onClick={() => setEditingId(customer.id)}>
        <Pencil data-icon="inline-start" /> Edit
      </Button>
    </>
  ) : undefined;

  return (
    <RecordSheet
      open={!!id && !missing}
      onClose={close}
      dirty={editing && dirty}
      title={adding ? "Add customer" : (customer?.name ?? "Customer")}
      description={
        adding
          ? "Only the name is required. A phone or email has to be unique."
          : customer && (
              <span className="flex flex-wrap items-center gap-2">
                <span>Customer since {new Date(customer.createdAt).toLocaleDateString()}</span>
                {customer.status === "ARCHIVED" && <Badge variant="secondary">Archived</Badge>}
              </span>
            )
      }
      footer={footer}
    >
      {editing ? (
        <CustomerForm
          key={adding ? "new" : customer!.id}
          id={FORM_ID}
          defaultValues={adding ? emptyCustomerForm : customerToForm(customer!)}
          onDirtyChange={setDirty}
          serverError={serverError}
          onSubmit={(values) => {
            const input = formToCustomer(values);
            if (adding) {
              create.mutate(input, {
                onSuccess: (created) => {
                  toast.success(`${created.name} added.`);
                  setDirty(false);
                  onCreated(created.id);
                },
              });
            } else {
              update.mutate(
                { id: customer!.id, input },
                {
                  onSuccess: () => {
                    toast.success("Saved.");
                    setEditingId(null);
                    setDirty(false);
                  },
                },
              );
            }
          }}
        />
      ) : customer ? (
        <>
          {customer.visits !== undefined && (
            <div className="grid grid-cols-3 gap-2 rounded-2xl border p-3 text-center">
              <Stat label="Visits" value={String(customer.visits)} />
              <Stat label="Spent" value={formatCentavos(customer.spent ?? 0)} />
              <Stat
                label="Last purchase"
                value={customer.lastPurchaseAt ? new Date(customer.lastPurchaseAt).toLocaleDateString() : "—"}
              />
            </div>
          )}
          <DetailList
            items={[
              {
                label: "Phone",
                value: customer.phone && (
                  <a className="underline-offset-4 hover:underline" href={`tel:${customer.phone}`}>
                    {customer.phone}
                  </a>
                ),
              },
              {
                label: "Email",
                value: customer.email && (
                  <a className="underline-offset-4 hover:underline" href={`mailto:${customer.email}`}>
                    {customer.email}
                  </a>
                ),
              },
              { label: "Address", value: customer.address, wide: true },
              { label: "TIN", value: customer.tin },
              { label: "Notes", value: customer.notes, wide: true },
            ]}
          />
          {customer.recentSales && (
            <>
              <Separator />
              <section className="flex flex-col gap-2" aria-label="Latest sales">
                <h3 className="text-sm font-medium">Latest sales</h3>
                {customer.recentSales.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No sales yet. Attach them at the register when they buy.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y rounded-2xl border">
                    {customer.recentSales.map((sale) => (
                      <li key={sale.id}>
                        <Link
                          href={`${ROUTES.sales}?sale=${sale.id}`}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-sm outline-none hover:bg-muted/40 focus-visible:bg-muted/60"
                        >
                          <span className="flex flex-col">
                            <span className="font-medium tabular-nums">#{sale.receiptNo}</span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(sale.createdAt).toLocaleString()}
                            </span>
                          </span>
                          <span className="flex flex-col items-end">
                            <span className="tabular-nums">{formatCentavos(sale.total)}</span>
                            <span className="text-xs text-muted-foreground">{SALE_STATUS[sale.status]}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </>
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading customer">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="truncate font-medium tabular-nums">{value}</span>
    </div>
  );
}
