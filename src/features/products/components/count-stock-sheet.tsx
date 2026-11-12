"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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
import { useSession } from "@/features/auth/hooks/use-session";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useCountStock } from "../hooks/use-product-mutations";
import { formatQuantity, formatSignedQuantity } from "../lib/format";
import { fromMilli, quantityError, toMilli } from "../lib/quantity";
import { MAX_PAGE_SIZE, productsService } from "../services/products.service";
import { ALL_CATEGORIES, CategoryFilter } from "./catalog-toolbar";
import { fromRow, StockItemPicker, type StockItem } from "./stock-item-picker";
import { ReasonCodeSelect } from "./reason-code-select";
import type { StockReasonCode } from "../types";

type Line = { item: StockItem; counted: string };

// Plenty for a shelf or a whole small store; a bigger count can go category by category.
const MAX_LINES = 500;

const differenceOf = (line: Line) => toMilli(line.counted) - toMilli(line.item.onHand);

/**
 * A stock count: list the items (a category, everything, or one by one),
 * type what's on the shelf, review only the differences, save once. pos-api
 * compares against what's on hand *when saved*, so sales during the count
 * aren't lost. Rendered with a fresh `key` each time it opens.
 */
export function CountStockSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: session } = useSession();
  const countStock = useCountStock();
  const [step, setStep] = useState<"count" | "review">("count");
  const [lines, setLines] = useState<Line[]>([]);
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [blind, setBlind] = useState(false);
  const [reason, setReason] = useState("");
  // A count mostly fixes the record; change it when the differences have one clear cause.
  const [reasonCode, setReasonCode] = useState<StockReasonCode>("CORRECTION");
  const [submitted, setSubmitted] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);

  const addItems = (items: StockItem[]) =>
    setLines((current) => {
      const have = new Set(current.map((l) => l.item.variantId));
      const fresh = items.filter((item) => !have.has(item.variantId)).map((item) => ({ item, counted: "" }));
      return [...current, ...fresh].slice(0, MAX_LINES);
    });

  /** Every tracked item in the chosen category (or all), page by page. */
  async function loadItems() {
    setLoading(true);
    try {
      const items: StockItem[] = [];
      for (let page = 1; items.length < MAX_LINES; page++) {
        const result = await productsService.inventory(session!.accessToken, {
          page,
          pageSize: MAX_PAGE_SIZE,
          filter: "all",
          sort: "name",
          categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
        });
        items.push(...result.items.map(fromRow));
        if (page * result.pageSize >= result.total) break;
      }
      addItems(items);
      if (items.length >= MAX_LINES) toast.info(`Loaded the first ${MAX_LINES} items. Count the rest category by category.`);
      else if (items.length === 0) toast.info("No tracked items there.");
    } catch {
      toast.error("Couldn't load the items. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const update = (variantId: string, counted: string) =>
    setLines((current) => current.map((l) => (l.item.variantId === variantId ? { ...l, counted } : l)));

  const counted = lines.filter((l) => l.counted.trim());
  const problems = new Map(
    counted.map((l) => [l.item.variantId, quantityError(l.counted, l.item.unit)] as const).filter(([, p]) => p),
  );
  const changes = counted.filter((l) => !problems.has(l.item.variantId) && differenceOf(l) !== 0);
  const matched = counted.length - changes.length - problems.size;
  const reasonProblem = reason.trim() ? null : "Say what this count was, e.g. Monthly count, Bakery shelf.";

  function save() {
    setSubmitted(true);
    if (problems.size > 0 || counted.length === 0 || reasonProblem) return;
    countStock.mutate(
      {
        reason: reason.trim(),
        reasonCode,
        lines: counted.map((l) => ({ variantId: l.item.variantId, countedQty: l.counted.trim() })),
      },
      {
        onSuccess: (result) => {
          // A sale during the count changes the difference pos-api records; say so.
          const shifted = result.lines.some((r) => {
            const line = counted.find((l) => l.item.variantId === r.variantId);
            return line && toMilli(r.before) !== toMilli(line.item.onHand);
          });
          toast.success(
            `${result.adjusted} ${result.adjusted === 1 ? "item" : "items"} adjusted.` +
              (shifted ? " Some differences changed because of sales during the count." : ""),
          );
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the count."),
      },
    );
  }

  const requestClose = (next: boolean) => {
    if (!next && counted.length > 0 && !countStock.isSuccess) setConfirmingClose(true);
    else onOpenChange(next);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
          <SheetHeader className="border-b">
            <SheetTitle>{step === "count" ? "Count stock" : "Review the differences"}</SheetTitle>
            <SheetDescription>
              {step === "count"
                ? "List the items, type what's on the shelf, then review. Items you leave blank aren't counted."
                : "Only items whose count differs are changed. Sales made while you counted are taken into account."}
            </SheetDescription>
          </SheetHeader>

          {step === "count" ? (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryFilter value={categoryId} onChange={setCategoryId} />
                <Button variant="outline" disabled={loading} onClick={() => void loadItems()}>
                  {loading ? "Loading…" : categoryId === ALL_CATEGORIES ? "Load all items" : "Load this category"}
                </Button>
                <Field orientation="horizontal" className="ml-auto w-auto">
                  <Switch id="blind-count" checked={blind} onCheckedChange={(checked) => setBlind(!!checked)} />
                  <FieldContent>
                    <FieldLabel htmlFor="blind-count">Blind count</FieldLabel>
                    <FieldDescription className="text-xs">Hide what the system expects</FieldDescription>
                  </FieldContent>
                </Field>
              </div>
              <StockItemPicker onPick={(item) => addItems([item])} />

              {lines.length === 0 ? (
                <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Load a category or everything, or add items one by one.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead className="text-xs text-muted-foreground">Item</TableHead>
                        {!blind && <TableHead className="text-right text-xs text-muted-foreground">Expected</TableHead>}
                        <TableHead className="text-xs text-muted-foreground">Counted</TableHead>
                        {!blind && <TableHead className="text-right text-xs text-muted-foreground">Difference</TableHead>}
                        <TableHead className="w-0" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.map((line) => {
                        const { item } = line;
                        const problem = line.counted.trim() ? problems.get(item.variantId) : null;
                        const diff = line.counted.trim() && !problem ? differenceOf(line) : null;
                        return (
                          <TableRow key={item.variantId}>
                            <TableCell className="py-2">
                              <span className="font-medium">{item.productName}</span>
                              {item.variantName && <span className="text-muted-foreground"> · {item.variantName}</span>}
                            </TableCell>
                            {!blind && (
                              <TableCell className="py-2 text-right text-muted-foreground tabular-nums">
                                {formatQuantity(item.onHand, item.unit)}
                              </TableCell>
                            )}
                            <TableCell className="py-2">
                              <InputGroup className="w-32">
                                <InputGroupInput
                                  aria-label={`Counted ${item.productName}`}
                                  inputMode={item.unit.precision ? "decimal" : "numeric"}
                                  value={line.counted}
                                  aria-invalid={!!problem}
                                  onChange={(e) => update(item.variantId, e.target.value)}
                                />
                                <InputGroupAddon align="inline-end">
                                  <InputGroupText>{item.unit.symbol}</InputGroupText>
                                </InputGroupAddon>
                              </InputGroup>
                              {problem && <p className="mt-1 text-xs text-destructive">{problem}</p>}
                            </TableCell>
                            {!blind && (
                              <TableCell
                                className={cn(
                                  "py-2 text-right tabular-nums",
                                  diff !== null && diff < 0 && "text-destructive",
                                  diff !== null && diff > 0 && "text-primary",
                                )}
                              >
                                {diff === null ? "—" : diff === 0 ? "Matches" : formatSignedQuantity(fromMilli(diff, item.unit.precision), item.unit)}
                              </TableCell>
                            )}
                            <TableCell className="py-2">
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Remove ${item.productName}`}
                                onClick={() => setLines(lines.filter((l) => l !== line))}
                              >
                                <Trash2 />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">
              {changes.length === 0 ? (
                <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Everything you counted matches. Saving records nothing.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead className="text-xs text-muted-foreground">Item</TableHead>
                        <TableHead className="text-right text-xs text-muted-foreground">Expected</TableHead>
                        <TableHead className="text-right text-xs text-muted-foreground">Counted</TableHead>
                        <TableHead className="text-right text-xs text-muted-foreground">Difference</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {changes.map((line) => {
                        const diff = differenceOf(line);
                        return (
                          <TableRow key={line.item.variantId}>
                            <TableCell className="py-2">
                              <span className="font-medium">{line.item.productName}</span>
                              {line.item.variantName && (
                                <span className="text-muted-foreground"> · {line.item.variantName}</span>
                              )}
                            </TableCell>
                            <TableCell className="py-2 text-right text-muted-foreground tabular-nums">
                              {formatQuantity(line.item.onHand, line.item.unit)}
                            </TableCell>
                            <TableCell className="py-2 text-right tabular-nums">
                              {formatQuantity(line.counted.trim(), line.item.unit)}
                            </TableCell>
                            <TableCell
                              className={cn("py-2 text-right font-medium tabular-nums", diff < 0 ? "text-destructive" : "text-primary")}
                            >
                              {formatSignedQuantity(fromMilli(diff, line.item.unit.precision), line.item.unit)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              {matched > 0 && (
                <p className="text-sm text-muted-foreground">
                  {matched} {matched === 1 ? "item matches" : "items match"} and won&apos;t change.
                </p>
              )}
              <Field data-invalid={submitted && !!reasonProblem}>
                <FieldLabel htmlFor="count-reason">What was counted</FieldLabel>
                <Input
                  id="count-reason"
                  autoFocus
                  placeholder="Monthly count, Bakery shelf"
                  maxLength={200}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                {submitted && reasonProblem && <FieldError>{reasonProblem}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="count-reason-code">Reason for the differences</FieldLabel>
                <ReasonCodeSelect id="count-reason-code" value={reasonCode} onChange={setReasonCode} />
              </Field>
            </div>
          )}

          <SheetFooter className="flex-row items-center justify-between border-t">
            {step === "count" ? (
              <>
                <span className="text-sm text-muted-foreground">
                  {counted.length} of {lines.length} counted
                </span>
                <Button disabled={counted.length === 0 || problems.size > 0} onClick={() => setStep("review")}>
                  Review
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setStep("count")}>
                  Back to counting
                </Button>
                <Button disabled={countStock.isPending} onClick={save}>
                  <ClipboardCheck data-icon="inline-start" />
                  {countStock.isPending ? "Saving…" : "Save count"}
                </Button>
              </>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmingClose} onOpenChange={setConfirmingClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this count?</AlertDialogTitle>
            <AlertDialogDescription>
              The {counted.length} {counted.length === 1 ? "item" : "items"} you counted haven&apos;t been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep counting</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmingClose(false);
                onOpenChange(false);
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
