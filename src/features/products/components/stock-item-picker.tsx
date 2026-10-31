"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ScanBarcode } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useSession } from "@/features/auth/hooks/use-session";
import { useFindByCode } from "@/features/register/hooks/use-checkout";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatQuantity } from "../lib/format";
import { productsService } from "../services/products.service";
import type { Unit } from "../types";

/** A tracked item, as the delivery and count sheets need it. */
export type StockItem = {
  variantId: string;
  productName: string;
  /** Null for a product's only variant ("Regular"). */
  variantName: string | null;
  unit: Unit;
  onHand: string;
  /** Centavos per unit; only present with COST_VIEW. */
  cost: number | null;
};

/**
 * Finds tracked items to add to a sheet. Enter looks for an exact barcode or
 * SKU first (so a USB scanner works); typing shows matching items to pick.
 */
export function StockItemPicker({ onPick }: { onPick: (item: StockItem) => void }) {
  const { data: session } = useSession();
  const findByCode = useFindByCode();
  const [text, setText] = useState("");
  const search = useDebouncedValue(text.trim(), 250);

  const { data: matches = [] } = useQuery({
    queryKey: ["stock-picker", search],
    queryFn: async () =>
      (await productsService.inventory(session!.accessToken, { page: 1, pageSize: 8, search, filter: "all" })).items,
    enabled: !!session && search.length > 0,
  });

  function pick(item: StockItem) {
    onPick(item);
    setText("");
  }

  async function onEnter() {
    const code = text.trim();
    if (!code) return;
    try {
      const match = await findByCode(code);
      if (match?.variant.stock) {
        return pick({
          variantId: match.variant.id,
          productName: match.product.name,
          variantName: match.variant.name === "Regular" ? null : match.variant.name,
          unit: match.variant.unit,
          onHand: match.variant.stock.quantity,
          cost: match.variant.cost ?? null,
        });
      }
      if (match) return toast.error(`${match.product.name} doesn't track stock.`);
      if (matches.length === 1) return pick(fromRow(matches[0]));
      if (matches.length === 0) toast.error(`Nothing matches "${code}".`);
    } catch {
      toast.error("Couldn't look that up. Check your connection.");
    }
  }

  return (
    <div className="relative">
      <InputGroup>
        <InputGroupInput
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void onEnter();
            }
          }}
          placeholder="Scan a barcode, or search by name or SKU"
          aria-label="Add an item"
        />
        <InputGroupAddon>
          <ScanBarcode />
        </InputGroupAddon>
      </InputGroup>
      {search && matches.length > 0 && text.trim() && (
        <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {matches.map((row) => (
            <li key={row.variant.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                onClick={() => pick(fromRow(row))}
              >
                <span className="min-w-0 truncate">
                  {row.product.name}
                  {row.variant.name !== "Regular" && <span className="text-muted-foreground"> · {row.variant.name}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatQuantity(row.quantity, row.variant.unit)} on hand
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** An inventory row as a sheet line. */
export function fromRow(row: {
  product: { name: string };
  variant: { id: string; name: string; unit: Unit };
  quantity: string;
  cost?: number | null;
}): StockItem {
  return {
    variantId: row.variant.id,
    productName: row.product.name,
    variantName: row.variant.name === "Regular" ? null : row.variant.name,
    unit: row.variant.unit,
    onHand: row.quantity,
    cost: row.cost ?? null,
  };
}
