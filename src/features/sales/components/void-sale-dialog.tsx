"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, PackageOpen, Wallet } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";
import { formatCentavos } from "@/features/products/lib/format";
import { formatReceiptNo, type Sale } from "@/features/register/types";
import { useVoidSale } from "../hooks/use-sales";
import { GiveBack, HoldToConfirm, ReasonPicker } from "./action-parts";

const VOID_REASONS = ["Rang up wrong items", "Customer changed mind", "Duplicate sale", "Test sale"];

/**
 * Admin only: cancel a whole sale. Can't be undone; the stock goes back. It
 * says exactly what happens first, and the button has to be held, so no void
 * happens from one stray tap. Ends on a "Give back ₱…" screen.
 */
export function VoidSaleDialog({
  sale,
  onOpenChange,
  onPrint,
}: {
  sale: Sale | null;
  onOpenChange: (open: boolean) => void;
  onPrint: (sale: Sale) => void;
}) {
  const voidSale = useVoidSale();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<Sale | null>(null);
  const problem = reason.trim() ? null : "Pick a reason, for the record.";
  const itemCount = sale?.items.length ?? 0;

  function confirm() {
    setSubmitted(true);
    setFailure(null);
    if (!sale || problem) return;
    voidSale.mutate(
      { id: sale.id, reason: reason.trim() },
      {
        onSuccess: (voided) => setDone(voided),
        onError: (error) => setFailure(error instanceof ApiError ? error.message : "Couldn't void the sale."),
      },
    );
  }

  return (
    <AlertDialog open={!!sale} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: DURATION.base }}
            >
              <AlertDialogHeader className="sr-only">
                <AlertDialogTitle>Voided</AlertDialogTitle>
                <AlertDialogDescription>Give the customer back {formatCentavos(done.total)}.</AlertDialogDescription>
              </AlertDialogHeader>
              <GiveBack
                title={`Voided receipt #${formatReceiptNo(done.receiptNo)}`}
                amount={done.total}
                detail="Everything on it is back in stock."
                onPrint={() => onPrint(done)}
                onDone={() => onOpenChange(false)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="form"
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: DURATION.fast }}
              className="flex flex-col gap-4"
            >
              <AlertDialogHeader>
                <AlertDialogTitle>Void receipt #{sale && formatReceiptNo(sale.receiptNo)}?</AlertDialogTitle>
                <AlertDialogDescription>The whole sale is cancelled. This can&apos;t be undone.</AlertDialogDescription>
              </AlertDialogHeader>

              <ul className="flex flex-col gap-2 rounded-2xl border p-3 text-sm">
                <li className="flex items-center gap-2">
                  <Wallet className="size-4 text-muted-foreground" />
                  Give back <span className="font-semibold tabular-nums">{sale && formatCentavos(sale.total)}</span>
                </li>
                <li className="flex items-center gap-2">
                  <PackageOpen className="size-4 text-muted-foreground" />
                  {itemCount} {itemCount === 1 ? "item goes" : "items go"} back on the shelf
                </li>
              </ul>

              {failure && (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Couldn&apos;t void</AlertTitle>
                  <AlertDescription>{failure}</AlertDescription>
                </Alert>
              )}

              <Field data-invalid={submitted && !!problem}>
                <FieldLabel htmlFor="void-reason">Reason</FieldLabel>
                <ReasonPicker
                  id="void-reason"
                  presets={VOID_REASONS}
                  value={reason}
                  onChange={setReason}
                  invalid={submitted && !!problem}
                />
                {submitted && problem && <FieldError>{problem}</FieldError>}
              </Field>

              <AlertDialogFooter>
                <AlertDialogCancel>Keep the sale</AlertDialogCancel>
                {voidSale.isPending ? (
                  <HoldToConfirm onConfirm={() => {}} disabled>
                    <Spinner data-icon="inline-start" />
                    Voiding…
                  </HoldToConfirm>
                ) : (
                  <HoldToConfirm onConfirm={confirm}>Hold to void</HoldToConfirm>
                )}
              </AlertDialogFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </AlertDialogContent>
    </AlertDialog>
  );
}
