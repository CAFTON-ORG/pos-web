"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { ApiError } from "@/lib/api/client";
import { formatCentavos } from "@/features/products/lib/format";
import { formatReceiptNo, type Sale } from "@/features/register/types";
import { useVoidSale } from "../hooks/use-sales";

/** Admin only: cancel a whole sale. Can't be undone; the stock goes back. */
export function VoidSaleDialog({
  sale,
  onVoided,
  onOpenChange,
}: {
  sale: Sale | null;
  onVoided: (sale: Sale) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const voidSale = useVoidSale();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const problem = reason.trim() ? null : "Say why, for the record.";

  function confirm(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!sale || problem) return;
    voidSale.mutate(
      { id: sale.id, reason: reason.trim() },
      {
        onSuccess: (voided) => onVoided(voided),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't void the sale."),
      },
    );
  }

  return (
    <AlertDialog open={!!sale} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <form onSubmit={confirm} noValidate className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Void receipt #{sale && formatReceiptNo(sale.receiptNo)}?</AlertDialogTitle>
            <AlertDialogDescription>
              The whole {sale && formatCentavos(sale.total)} sale is cancelled and every item goes back into stock. Hand
              the customer their money back. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field data-invalid={submitted && !!problem}>
            <FieldLabel htmlFor="void-reason">Reason</FieldLabel>
            <Input
              id="void-reason"
              autoFocus
              maxLength={200}
              placeholder="Rang up the wrong items, customer changed their mind…"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            {submitted && problem && <FieldError>{problem}</FieldError>}
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep the sale</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={voidSale.isPending}>
              {voidSale.isPending ? "Voiding…" : "Void sale"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
