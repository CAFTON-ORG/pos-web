"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ArchiveToggle, DetailList, RecordSheet } from "@/components/shared/records/record-sheet";
import { formatCentavos } from "@/features/products/lib/format";
import { ApiError } from "@/lib/api/client";
import { locationHooks, useMakeDefaultLocation } from "../hooks/use-locations";
import { emptyLocationForm, formToLocation, locationToForm } from "../schemas/location.schema";
import { typeLabel } from "../types";
import { LocationForm } from "./location-form";

const FORM_ID = "location-form";
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Couldn't change that. Try again.");

/**
 * One store or warehouse, from `?location=` (or `?location=new`): what it is,
 * what's stocked there, who works there, Edit, Make default, and Archive /
 * Restore. pos-api refuses to archive the default or a location with stock,
 * and says why; that reason is shown as it comes.
 */
export function LocationSheet({
  id,
  onClose,
  onCreated,
}: {
  id: string | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const adding = id === "new";
  const { data: location, error, isLoading } = locationHooks.useOne(adding ? null : id);
  const create = locationHooks.useCreate();
  const update = locationHooks.useUpdate();
  const setArchived = locationHooks.useSetArchived();
  const makeDefault = useMakeDefaultLocation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const editing = adding || (!!location && editingId === location.id);

  const missing = !!id && !adding && error instanceof ApiError && error.status === 404;
  useEffect(() => {
    if (!missing) return;
    toast.error("That location doesn't exist.");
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
  const archived = location?.status === "ARCHIVED";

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
        {adding ? "Add location" : "Save changes"}
      </Button>
    </>
  ) : location ? (
    <>
      {!location.isDefault && (
        <ArchiveToggle
          archived={archived}
          name={location.name}
          consequence="It won't be offered for sales or stock changes. Its history stays."
          pending={setArchived.isPending}
          onChange={(next) =>
            setArchived.mutate(
              { id: location.id, archived: next },
              {
                onSuccess: () => toast.success(next ? `${location.name} archived.` : `${location.name} restored.`),
                onError: (e) => toast.error(errorText(e)),
              },
            )
          }
        />
      )}
      {!location.isDefault && !archived && location.type === "STORE" && (
        <Button
          variant="outline"
          disabled={makeDefault.isPending}
          onClick={() =>
            makeDefault.mutate(location.id, {
              onSuccess: () => toast.success(`${location.name} is now the default location.`),
              onError: (e) => toast.error(errorText(e)),
            })
          }
        >
          {makeDefault.isPending ? <Spinner data-icon="inline-start" /> : <Star data-icon="inline-start" />}
          Make default
        </Button>
      )}
      <Button onClick={() => setEditingId(location.id)}>
        <Pencil data-icon="inline-start" /> Edit
      </Button>
    </>
  ) : undefined;

  return (
    <RecordSheet
      open={!!id && !missing}
      onClose={close}
      dirty={editing && dirty}
      title={adding ? "Add location" : (location?.name ?? "Location")}
      description={
        adding
          ? "A store sells; a warehouse only keeps stock."
          : location && (
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{typeLabel(location.type)}</Badge>
                {location.code && <span className="font-mono">{location.code}</span>}
                {location.isDefault && <Badge>Default</Badge>}
                {archived && <Badge variant="secondary">Archived</Badge>}
              </span>
            )
      }
      footer={footer}
    >
      {editing ? (
        <LocationForm
          key={adding ? "new" : location!.id}
          id={FORM_ID}
          defaultValues={adding ? emptyLocationForm : locationToForm(location!)}
          onDirtyChange={setDirty}
          serverError={serverError}
          typeLocked={
            !adding && location?.isDefault
              ? "The default location has to be a store. Make another store the default to change this."
              : undefined
          }
          onSubmit={(values) => {
            const input = formToLocation(values);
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
                { id: location!.id, input },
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
      ) : location ? (
        <>
          {location.isDefault && (
            <p className="rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">
              The default location: sales and stock changes go here unless someone picks another, and staff who
              aren&apos;t assigned anywhere work here.
            </p>
          )}
          <DetailList
            items={[
              { label: "Address", value: location.address, wide: true },
              { label: "Phone", value: location.phone },
              { label: "Staff assigned", value: location.staffCount ?? null },
              { label: "Items in stock", value: location.stockedItems ?? null },
              {
                label: "Stock value",
                value: location.stockValue === undefined ? null : formatCentavos(location.stockValue),
              },
              { label: "Added", value: new Date(location.createdAt).toLocaleDateString() },
            ]}
          />
        </>
      ) : isLoading ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading location">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      ) : null}
    </RecordSheet>
  );
}
