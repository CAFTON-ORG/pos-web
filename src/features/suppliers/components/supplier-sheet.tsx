"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ArchiveToggle, DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { ApiError } from "@/lib/api/client";
import Link from "next/link";
import { ClipboardList, FileText } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { formatCentavos } from "@/features/products/lib/format";
import type { Supplier } from "../types";
import { supplierHooks } from "../hooks/use-suppliers";
import { emptySupplierForm, formToSupplier, supplierToForm } from "../schemas/supplier.schema";
import { termsLabel } from "../types";
import { SupplierForm } from "./supplier-form";

const FORM_ID = "supplier-form";

/**
 * One supplier, from `?supplier=` (or `?supplier=new` to add one): where
 * purchasing stands with them (open orders, what's owed), contact details and
 * terms, Edit, and Archive / Restore for people who can manage purchasing.
 */
export function SupplierSheet({
  id,
  canManage,
  onClose,
  onCreated,
}: {
  id: string | null;
  canManage: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: supplier, error, isLoading } = supplierHooks.useOne(adding ? null : id);
  const create = supplierHooks.useCreate();
  const update = supplierHooks.useUpdate();
  const setArchived = supplierHooks.useSetArchived();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const editing = adding || (!!supplier && editingId === supplier.id);

  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;
  useEffect(() => {
    if (!missing) return;
    toast.error("That supplier doesn't exist.");
    onClose();
  }, [missing, onClose]);

  const close = () => {
    setEditingId(null);
    setDirty(false);
    onClose();
  };
  const pending = create.isPending || update.isPending;
  const serverError =
    (create.error ?? update.error) instanceof ApiError ? (create.error ?? update.error)!.message : null;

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
        {adding ? "Add supplier" : "Save changes"}
      </Button>
    </>
  ) : supplier && canManage ? (
    <>
      <ArchiveToggle
        archived={supplier.status === "ARCHIVED"}
        name={supplier.name}
        consequence="They won't be offered for new purchase orders. Past records keep pointing at them."
        pending={setArchived.isPending}
        onChange={(archived) =>
          setArchived.mutate(
            { id: supplier.id, archived },
            {
              onSuccess: () => toast.success(archived ? `${supplier.name} archived.` : `${supplier.name} restored.`),
              onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't change that. Try again."),
            },
          )
        }
      />
      <Button onClick={() => setEditingId(supplier.id)}>
        <Pencil data-icon="inline-start" /> Edit
      </Button>
    </>
  ) : undefined;

  return (
    <RecordSheet
      open={!!id && !missing}
      onClose={close}
      dirty={editing && dirty}
      title={adding ? "Add supplier" : (supplier?.name ?? "Supplier")}
      description={
        adding
          ? "Who you buy from. Only the name is required."
          : supplier && (
              <span className="flex flex-wrap items-center gap-2">
                {supplier.code && <span className="font-mono">{supplier.code}</span>}
                {supplier.status === "ARCHIVED" && <Badge variant="secondary">Archived</Badge>}
              </span>
            )
      }
      footer={footer}
    >
      {editing ? (
        <SupplierForm
          key={adding ? "new" : supplier!.id}
          id={FORM_ID}
          defaultValues={adding ? emptySupplierForm : supplierToForm(supplier!)}
          onDirtyChange={setDirty}
          serverError={serverError}
          onSubmit={(values) => {
            const input = formToSupplier(values);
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
                { id: supplier!.id, input },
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
      ) : supplier ? (
        <div className="flex flex-col gap-5">
          <SupplierPurchasing supplier={supplier} />
          <DetailList
            items={[
              { label: "Contact person", value: supplier.contactName },
              { label: "Payment terms", value: termsLabel(supplier.paymentTermsDays) },
              {
                label: "Phone",
                value: supplier.phone && (
                  <a className="underline-offset-4 hover:underline" href={`tel:${supplier.phone}`}>
                    {supplier.phone}
                  </a>
                ),
              },
              {
                label: "Email",
                value: supplier.email && (
                  <a className="underline-offset-4 hover:underline" href={`mailto:${supplier.email}`}>
                    {supplier.email}
                  </a>
                ),
              },
              { label: "Address", value: supplier.address, wide: true },
              { label: "TIN", value: supplier.tin },
              { label: "Added", value: new Date(supplier.createdAt).toLocaleDateString() },
              { label: "Notes", value: supplier.notes, wide: true },
            ]}
          />
        </div>
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading supplier">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : null}
    </RecordSheet>
  );
}

/** Where purchasing stands with this supplier, with links to their orders and invoices. */
function SupplierPurchasing({ supplier }: { supplier: Supplier }) {
  const p = supplier.purchasing;
  if (!p || supplier.status === "ARCHIVED") return null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border p-3">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Open orders</span>
          <span className="font-medium tabular-nums">{p.openOrders}</span>
        </div>
        {p.net !== undefined && (
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">You owe them</span>
            <span className="font-medium tabular-nums">{formatCentavos(p.net)}</span>
            {!!p.unappliedCredit && (
              <span className="text-xs text-muted-foreground">
                after {formatCentavos(p.unappliedCredit)} in credits
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          render={<Link href={`${ROUTES.purchaseOrders}?supplier=${supplier.id}`} />}
          nativeButton={false}
        >
          <ClipboardList data-icon="inline-start" /> Orders
        </Button>
        {p.net !== undefined && (
          <Button
            variant="outline"
            size="sm"
            render={<Link href={`${ROUTES.supplierInvoices}?supplier=${supplier.id}`} />}
            nativeButton={false}
          >
            <FileText data-icon="inline-start" /> Invoices
          </Button>
        )}
      </div>
    </div>
  );
}
