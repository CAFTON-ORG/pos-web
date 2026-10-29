"use client";

import { forwardRef, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, PackageSearch, ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useProducts } from "@/features/products/hooks/use-products";
import { ALL_CATEGORIES, CategoryFilter } from "@/features/products/components/catalog-toolbar";
import { ProductThumb } from "@/features/products/components/product-thumb";
import { formatPriceRange } from "@/features/products/lib/format";
import { toMilli } from "@/features/products/lib/quantity";
import type { Product, ProductVariant } from "@/features/products/types";
import { useFindByCode } from "../hooks/use-checkout";

/** Every variant that can be sold right now. */
export const sellable = (product: Product) => product.variants.filter((v) => v.status === "ACTIVE");

const isOut = (variant: ProductVariant) => !!variant.stock && toMilli(variant.stock.quantity) <= 0;

/**
 * Find what to sell: type to filter the grid, or scan. A USB scanner types
 * the code and presses Enter, so Enter first looks for an exact barcode/SKU.
 */
export const ItemBrowser = forwardRef<
  HTMLInputElement,
  {
    onPickProduct: (product: Product) => void;
    onScanned: (product: Product, variant: ProductVariant) => void;
  }
>(function ItemBrowser({ onPickProduct, onScanned }, scanInput) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(query.trim(), 250);
  const findByCode = useFindByCode();
  const [looking, setLooking] = useState(false);

  const { data, isLoading } = useProducts({
    page,
    search: search || undefined,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    status: "ACTIVE",
  });
  const products = (data?.items ?? []).filter((p) => sellable(p).length > 0);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  async function onEnter() {
    const code = query.trim();
    if (!code || looking) return;
    setLooking(true);
    try {
      const match = await findByCode(code);
      if (match) {
        onScanned(match.product, match.variant);
        setQuery("");
        return;
      }
      // Not a code: if the search narrows to one item, Enter picks it.
      const only = products.length === 1 ? products[0] : null;
      if (only && search === code) {
        onPickProduct(only);
        setQuery("");
      } else if (!only) {
        toast.error(`Nothing matches "${code}".`);
      }
    } catch {
      toast.error("Couldn't look that up. Check your connection.");
    } finally {
      setLooking(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <InputGroup className="sm:flex-1">
          <InputGroupInput
            ref={scanInput}
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void onEnter();
              }
            }}
            placeholder="Scan a barcode, or search by name or SKU"
            aria-label="Scan or search items"
          />
          <InputGroupAddon>
            <ScanBarcode />
          </InputGroupAddon>
        </InputGroup>
        <CategoryFilter
          value={categoryId}
          onChange={(value) => {
            setCategoryId(value);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PackageSearch />
            </EmptyMedia>
            <EmptyTitle>{search ? "Nothing matches" : "No products to sell yet"}</EmptyTitle>
            <EmptyDescription>
              {search ? "Try another name, or scan the barcode." : "Add products on the Products page first."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => {
            const variants = sellable(product);
            const allOut = variants.every(isOut);
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => onPickProduct(product)}
                className="flex flex-col gap-2 rounded-lg border bg-card p-2 text-left transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <ProductThumb name={product.name} imageUrl={product.imageUrl} className="aspect-square size-auto w-full text-lg" />
                <div className="flex min-w-0 flex-col gap-0.5 px-1">
                  <span className="line-clamp-2 text-sm font-medium leading-tight">{product.name}</span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {formatPriceRange(variants.map((v) => v.price))}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {variants.length > 1 && <Badge variant="secondary">{variants.length} options</Badge>}
                    {allOut && <Badge variant="destructive">Out of stock</Badge>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          Page {page} of {pages}
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Next page"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
});
