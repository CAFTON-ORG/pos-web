"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, ListPlus, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/components/shared/page-header";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { pick, useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useModifierGroups, useSaveModifierGroup, useSetModifierGroupStatus } from "../hooks/use-modifier-groups";
import { centavosToPesos, formatCentavos, pesosToCentavos } from "../lib/format";
import { quantityError } from "../lib/quantity";
import type { ModifierGroup, ModifierGroupInput, Unit } from "../types";
import { StockItemPicker } from "./stock-item-picker";

const STATUSES = ["ACTIVE", "ARCHIVED"] as const;
const PESOS = /^\d{1,7}(\.\d{1,2})?$/;

const errorMessage = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

/** "Choose 1", "Optional, up to 2". */
export function selectRule(minSelect: number, maxSelect: number) {
  if (minSelect === 0) return maxSelect === 1 ? "Optional, 1" : `Optional, up to ${maxSelect}`;
  return minSelect === maxSelect ? `Choose ${minSelect}` : `Choose ${minSelect}–${maxSelect}`;
}

/**
 * Storage / Inventory → Modifiers (admin only): the choices the register asks
 * for on a product, like milk or extra shots. Each option adds to the price
 * and can use an add-on's stock. Products pick their groups in the product form.
 */
export function ModifiersView() {
  const { allowed } = useRequireRole("ADMIN");
  const { get, update } = useUrlState();
  const status = pick(get("status"), STATUSES, "ACTIVE");
  const { data: groups = [], isLoading } = useModifierGroups(status);
  const setStatus = useSetModifierGroupStatus();
  const [editing, setEditing] = useState<ModifierGroup | "new" | null>(null);
  if (!allowed) return null;

  async function changeStatus(group: ModifierGroup, next: "ACTIVE" | "ARCHIVED") {
    try {
      await setStatus.mutateAsync({ id: group.id, status: next });
      toast.success(
        next === "ARCHIVED" ? `${group.name} archived: the register stops asking for it.` : `${group.name} restored.`,
      );
    } catch (error) {
      toast.error(errorMessage(error, "Couldn't change it. Please try again."));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Modifiers"
        description="Choices the register asks for on a product, like milk or extra shots, and what they add to the price."
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[status]}
          onValueChange={(value) => value[0] && update({ status: value[0] === "ACTIVE" ? null : value[0] })}
          aria-label="Status"
        >
          <ToggleGroupItem value="ACTIVE" className="px-3">
            Active
          </ToggleGroupItem>
          <ToggleGroupItem value="ARCHIVED" className="px-3">
            Archived
          </ToggleGroupItem>
        </ToggleGroup>
        <Button className="sm:ml-auto" onClick={() => setEditing("new")}>
          <Plus data-icon="inline-start" />
          Add modifier group
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListPlus />
            </EmptyMedia>
            <EmptyTitle>{status === "ARCHIVED" ? "Nothing archived" : "No modifier groups yet"}</EmptyTitle>
            <EmptyDescription>
              {status === "ARCHIVED"
                ? "Groups you archive show up here, ready to restore."
                : "Add a group like Milk (Whole, Oat +₱25) or Extras (Extra shot +₱30), then tick it on the products that offer it."}
            </EmptyDescription>
          </EmptyHeader>
          {status === "ACTIVE" && (
            <EmptyContent>
              <Button onClick={() => setEditing("new")}>
                <Plus data-icon="inline-start" />
                Add modifier group
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead className="hidden sm:table-cell">Rule</TableHead>
                <TableHead>Options</TableHead>
                <TableHead className="hidden text-right md:table-cell">Products</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((g) => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">{g.name}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {selectRule(g.minSelect, g.maxSelect)}
                  </TableCell>
                  <TableCell className="max-w-80">
                    <div className="flex flex-wrap gap-1">
                      {g.modifiers.map((m) => (
                        <Badge key={m.id} variant="secondary" className="tabular-nums">
                          {m.name}
                          {m.priceDelta > 0 && ` +${formatCentavos(m.priceDelta)}`}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{g.productCount}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={<Button variant="ghost" size="icon-sm" aria-label={`Options for ${g.name}`} />}
                      >
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => setEditing(g)}>
                            <Pencil />
                            Edit
                          </DropdownMenuItem>
                          {g.status === "ACTIVE" ? (
                            <DropdownMenuItem onClick={() => void changeStatus(g, "ARCHIVED")}>
                              <Archive />
                              Archive
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => void changeStatus(g, "ACTIVE")}>
                              <ArchiveRestore />
                              Restore
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ModifierGroupSheet
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        group={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />
    </div>
  );
}

type OptionDraft = {
  id?: string;
  name: string;
  price: string;
  cost: string;
  item: { variantId: string; label: string; unit: Unit | null; unitSymbol: string } | null;
  quantity: string;
};

const blankOption = (): OptionDraft => ({ name: "", price: "", cost: "", item: null, quantity: "1" });

function ModifierGroupSheet({
  group,
  onOpenChange,
}: {
  group: ModifierGroup | "new" | null;
  onOpenChange: (open: boolean) => void;
}) {
  const existing = group && group !== "new" ? group : null;
  const { canViewCost } = useCatalogAccess();
  const save = useSaveModifierGroup();
  const [name, setName] = useState(existing?.name ?? "");
  const [minSelect, setMinSelect] = useState(String(existing?.minSelect ?? 0));
  const [maxSelect, setMaxSelect] = useState(String(existing?.maxSelect ?? 1));
  const [options, setOptions] = useState<OptionDraft[]>(
    existing
      ? existing.modifiers.map((m) => ({
          id: m.id,
          name: m.name,
          price: m.priceDelta ? centavosToPesos(m.priceDelta) : "",
          cost: centavosToPesos(m.costDelta ?? null),
          item: m.item
            ? { variantId: m.item.variantId, label: m.item.label, unit: null, unitSymbol: m.item.unit }
            : null,
          quantity: m.item?.quantity ?? "1",
        }))
      : [blankOption(), blankOption()],
  );
  const [pickingFor, setPickingFor] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const min = Number(minSelect);
  const max = Number(maxSelect);
  const filled = options.filter((o) => o.name.trim());
  const problems = {
    name: name.trim() ? null : "Give the group a name.",
    limits:
      !Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 1
        ? "Use whole numbers: at least 0, and a maximum of at least 1."
        : min > max
          ? "The minimum can't be more than the maximum."
          : min > filled.length
            ? `Add at least ${min} options, or lower the minimum.`
            : null,
    options: filled.length === 0 ? "Add at least one option." : null,
  };
  const optionProblem = (o: OptionDraft) => {
    if (!o.name.trim()) return null;
    if (o.price.trim() && !PESOS.test(o.price.trim())) return "Enter the price like 25 or 25.50.";
    if (o.cost.trim() && !PESOS.test(o.cost.trim())) return "Enter the cost like 8 or 8.50.";
    if (o.item?.unit) return quantityError(o.quantity, o.item.unit, { allowZero: false });
    if (o.item && !/^\d+(\.\d{1,3})?$/.test(o.quantity.trim())) return "Enter how much it uses, like 1 or 0.018.";
    return null;
  };
  const invalid = Object.values(problems).some(Boolean) || filled.some(optionProblem);

  const setOption = (index: number, patch: Partial<OptionDraft>) =>
    setOptions((list) => list.map((o, i) => (i === index ? { ...o, ...patch } : o)));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalid) return;
    const input: ModifierGroupInput = {
      name: name.trim(),
      minSelect: min,
      maxSelect: max,
      modifiers: filled.map((o) => ({
        id: o.id,
        name: o.name.trim(),
        priceDelta: pesosToCentavos(o.price) ?? 0,
        costDelta: canViewCost ? pesosToCentavos(o.cost) : null,
        variantId: o.item?.variantId ?? null,
        stockQuantity: o.item ? o.quantity.trim() : null,
      })),
    };
    try {
      const saved = await save.mutateAsync({ id: existing?.id, input });
      toast.success(existing ? `${saved.name} saved.` : `${saved.name} added. Tick it on the products that offer it.`);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "Couldn't save the group."));
    }
  }

  return (
    <Sheet open={!!group} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle>{existing ? `Edit ${existing.name}` : "Add a modifier group"}</SheetTitle>
          <SheetDescription>
            Options the cashier picks from when adding a product. Each can add to the price and use an add-on&apos;s
            stock.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto p-6">
            <FieldGroup>
              <Field data-invalid={submitted && !!problems.name}>
                <FieldLabel htmlFor="group-name">Name</FieldLabel>
                <Input
                  id="group-name"
                  autoFocus
                  maxLength={60}
                  placeholder="Milk, Extras, Sugar level"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {submitted && problems.name && <FieldError>{problems.name}</FieldError>}
              </Field>

              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={submitted && !!problems.limits}>
                  <FieldLabel htmlFor="group-min">Must choose at least</FieldLabel>
                  <Input
                    id="group-min"
                    inputMode="numeric"
                    value={minSelect}
                    onChange={(e) => setMinSelect(e.target.value)}
                  />
                  <FieldDescription>0 makes it optional.</FieldDescription>
                </Field>
                <Field data-invalid={submitted && !!problems.limits}>
                  <FieldLabel htmlFor="group-max">Can choose up to</FieldLabel>
                  <Input
                    id="group-max"
                    inputMode="numeric"
                    value={maxSelect}
                    onChange={(e) => setMaxSelect(e.target.value)}
                  />
                  <FieldDescription>1 means pick one.</FieldDescription>
                </Field>
              </FieldGroup>
              {submitted && problems.limits && <FieldError>{problems.limits}</FieldError>}

              <FieldSet>
                <FieldLegend>Options</FieldLegend>
                <FieldDescription>
                  In the order the register shows them. A required pick-one group starts on its first free option.
                </FieldDescription>
                <div className="flex flex-col gap-3">
                  {options.map((o, index) => {
                    const problem = submitted ? optionProblem(o) : null;
                    return (
                      <div key={o.id ?? `new-${index}`} className="flex flex-col gap-3 rounded-xl border p-3">
                        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto] sm:items-end">
                          <Field>
                            <FieldLabel htmlFor={`option-${index}-name`}>Option</FieldLabel>
                            <Input
                              id={`option-${index}-name`}
                              maxLength={60}
                              placeholder={index === 0 ? "Whole" : "Oat"}
                              value={o.name}
                              onChange={(e) => setOption(index, { name: e.target.value })}
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor={`option-${index}-price`}>Adds</FieldLabel>
                            <InputGroup>
                              <InputGroupAddon>
                                <InputGroupText>₱</InputGroupText>
                              </InputGroupAddon>
                              <InputGroupInput
                                id={`option-${index}-price`}
                                inputMode="decimal"
                                placeholder="0.00"
                                value={o.price}
                                onChange={(e) => setOption(index, { price: e.target.value })}
                              />
                            </InputGroup>
                          </Field>
                          {canViewCost ? (
                            <Field>
                              <FieldLabel htmlFor={`option-${index}-cost`}>Cost</FieldLabel>
                              <InputGroup>
                                <InputGroupAddon>
                                  <InputGroupText>₱</InputGroupText>
                                </InputGroupAddon>
                                <InputGroupInput
                                  id={`option-${index}-cost`}
                                  inputMode="decimal"
                                  placeholder={o.item ? "From item" : "Optional"}
                                  value={o.cost}
                                  onChange={(e) => setOption(index, { cost: e.target.value })}
                                />
                              </InputGroup>
                            </Field>
                          ) : (
                            <span />
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground"
                            aria-label={`Remove ${o.name || "option"}`}
                            disabled={options.length === 1}
                            onClick={() => setOptions((list) => list.filter((_, i) => i !== index))}
                          >
                            <Trash2 />
                          </Button>
                        </div>

                        {o.item ? (
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Uses</span>
                            <InputGroup className="w-32">
                              <InputGroupInput
                                aria-label={`How much of ${o.item.label} it uses`}
                                inputMode="decimal"
                                value={o.quantity}
                                onChange={(e) => setOption(index, { quantity: e.target.value })}
                              />
                              <InputGroupAddon align="inline-end">
                                <InputGroupText>{o.item.unitSymbol}</InputGroupText>
                              </InputGroupAddon>
                            </InputGroup>
                            <span className="min-w-0 truncate">of {o.item.label} per item</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Stop using stock"
                              onClick={() => setOption(index, { item: null, quantity: "1" })}
                            >
                              <X />
                            </Button>
                          </div>
                        ) : pickingFor === index ? (
                          <StockItemPicker
                            onPick={(item) => {
                              const label = item.variantName
                                ? `${item.productName} ${item.variantName}`
                                : item.productName;
                              setOption(index, {
                                item: {
                                  variantId: item.variantId,
                                  label,
                                  unit: item.unit,
                                  unitSymbol: item.unit.symbol,
                                },
                              });
                              setPickingFor(null);
                            }}
                          />
                        ) : (
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="self-start px-0"
                            onClick={() => setPickingFor(index)}
                          >
                            Uses stock of an add-on…
                          </Button>
                        )}
                        {problem && <FieldError>{problem}</FieldError>}
                      </div>
                    );
                  })}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="self-start"
                  onClick={() => setOptions((list) => [...list, blankOption()])}
                >
                  <Plus data-icon="inline-start" />
                  Add option
                </Button>
                {submitted && problems.options && <FieldError>{problems.options}</FieldError>}
              </FieldSet>
            </FieldGroup>
          </div>
          <SheetFooter className="flex-row justify-end border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : existing ? "Save changes" : "Add group"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
