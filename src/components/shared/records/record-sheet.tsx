"use client";

import { useState, type ReactNode } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * The modal a Management page opens for one record (the standard modal frame,
 * #123; wide for documents with lines). With `dirty` set, closing it asks
 * before throwing the edits away.
 */
export function RecordSheet({
  open,
  onClose,
  title,
  description,
  dirty = false,
  wide = false,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Unsaved edits in the sheet: closing asks first. */
  dirty?: boolean;
  /** Room for a document with lines (purchase orders, receipts, invoices). */
  wide?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) return;
          if (dirty) setConfirming(true);
          else onClose();
        }}
      >
        <DialogContent size={wide ? "3xl" : "default"}>
          <DialogHeader>
            <DialogTitle className="truncate">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <DialogBody className="gap-5">{children}</DialogBody>
          {footer && <DialogFooter>{footer}</DialogFooter>}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>What you typed hasn&apos;t been saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirming(false);
                onClose();
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Label / value pairs. Empty values show a dash, so the shape never jumps. */
export function DetailList({ items }: { items: { label: string; value: ReactNode; wide?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {items.map((item) => (
        <div key={item.label} className={cn("flex min-w-0 flex-col gap-0.5", item.wide && "col-span-2")}>
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="break-words whitespace-pre-line">
            {item.value === null || item.value === undefined || item.value === "" ? (
              <span className="text-muted-foreground">—</span>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Archive (asks first, saying what it means) or Restore (no question: it only
 * brings the record back).
 */
export function ArchiveToggle({
  archived,
  name,
  consequence,
  pending,
  onChange,
}: {
  archived: boolean;
  name: string;
  /** What archiving does, in a sentence: "They won't show in lists or at the register." */
  consequence: string;
  pending: boolean;
  onChange: (archived: boolean) => void;
}) {
  const [asking, setAsking] = useState(false);

  if (archived) {
    return (
      <Button variant="outline" disabled={pending} onClick={() => onChange(false)}>
        {pending ? <Spinner data-icon="inline-start" /> : <ArchiveRestore data-icon="inline-start" />}
        Restore
      </Button>
    );
  }

  return (
    <>
      <Button variant="outline" disabled={pending} onClick={() => setAsking(true)}>
        {pending ? <Spinner data-icon="inline-start" /> : <Archive data-icon="inline-start" />}
        Archive
      </Button>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {name}?</AlertDialogTitle>
            <AlertDialogDescription>{consequence} You can restore it any time from Archived.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setAsking(false);
                onChange(true);
              }}
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
