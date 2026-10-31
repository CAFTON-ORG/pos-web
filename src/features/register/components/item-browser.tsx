"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PackageSearch, ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Item, ItemContent } from "@/components/ui/item";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCategories, usePinnedProducts, useProductPages } from "@/features/products/hooks/use-products";
import { ALL_CATEGORIES } from "@/features/products/components/catalog-toolbar";
import { ProductThumb } from "@/features/products/components/product-thumb";
import { formatPriceRange } from "@/features/products/lib/format";
import { toMilli } from "@/features/products/lib/quantity";
import type { Product, ProductVariant } from "@/features/products/types";
import { useLookup } from "../hooks/use-checkout";
import { beep } from "../lib/scan-sound";

/** Every variant that can be sold right now. */
export const sellable = (product: Product) => product.variants.filter((v) => v.status === "ACTIVE");

export const isOut = (variant: ProductVariant) => !!variant.stock && toMilli(variant.stock.quantity) <= 0;

// Enough to fill a desktop grid a couple of times over before the next page loads.
const PAGE_SIZE = 40;

/**
 * Find what to sell: tap a quick key, type to filter the grid, or scan. A USB
 * scanner types the code and presses Enter, so Enter first looks for an exact
 * barcode/SKU.
 */
export const ItemBrowser = forwardRef<
  HTMLInputElement,
  {
    /** The store sells past zero, so out-of-stock items look like any other. */
    allowNegativeStock: boolean;
    onPickProduct: (product: Product) => void;
    onScanned: (product: Product, variant: ProductVariant) => void;
  }
>(function ItemBrowser({ allowNegativeStock, onPickProduct, onScanned }, scanInput) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const search = useDebouncedValue(query.trim(), 250);
  const lookup = useLookup();
  const [looking, setLooking] = useState(false);
  const { data: categories = [] } = useCategories();
  const { data: pinned = [] } = usePinnedProducts();

  const { data, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useProductPages({
    search: search || undefined,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    status: "ACTIVE",
    pageSize: PAGE_SIZE,
  });
  const products = (data?.pages.flatMap((p) => p.items) ?? []).filter((p) => sellable(p).length > 0);
  const quickKeys = pinned.filter((p) => sellable(p).length > 0);
  // Out of stock and the store won't sell below zero: still tappable, so the tap can say why.
  const dimmed = (product: Product) => !allowNegativeStock && sellable(product).every(isOut);

  // Load the next page as the end of the grid scrolls into view.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = end.current;
    if (!target || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "400px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  async function onEnter() {
    const code = query.trim();
    if (!code || looking) return;
    setLooking(true);
    try {
      const { match, products: found, total } = await lookup(code);
      if (match) {
        onScanned(match.product, match.variant);
        setQuery("");
        return;
      }
      // Not a code: if the search finds one item, Enter picks it. This uses what the lookup just
      // found, not the grid, which waits for typing to pause and may still show an older search.
      const sellableFound = found.filter((p) => sellable(p).length > 0);
      const complete = found.length === total; // Everything the search finds fit on the first page.
      if (complete && sellableFound.length === 1) {
        onPickProduct(sellableFound[0]);
        setQuery("");
      } else if (complete && sellableFound.length === 0) {
        beep("error");
        toast.error(`Nothing matches "${code}".`);
      } else {
        toast.info(`${complete ? sellableFound.length : total} items match "${code}". Tap the one you want.`);
      }
    } catch {
      beep("error");
      toast.error("Couldn't look that up. Check your connection.");
    } finally {
      setLooking(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <InputGroup>
        <InputGroupInput
          ref={scanInput}
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void onEnter();
            }
          }}
          placeholder="Scan a barcode, or search by name or SKU"
          aria-label="Scan or search items"
          aria-keyshortcuts="F2"
        />
        <InputGroupAddon>
          <ScanBarcode />
        </InputGroupAddon>
        <InputGroupAddon align="inline-end" className="hidden pointer-fine:flex">
          <Kbd>F2</Kbd>
        </InputGroupAddon>
      </InputGroup>

      {categories.length > 0 && (
        <div role="group" aria-label="Category" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {[{ id: ALL_CATEGORIES, name: "All" }, ...categories].map((category) => {
            const active = category.id === categoryId;
            return (
              <Button
                key={category.id}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                className="shrink-0 rounded-full"
                onClick={() => setCategoryId(category.id)}
              >
                {category.name}
              </Button>
            );
          })}
        </div>
      )}

      {/* Quick keys: the store's pinned best sellers, one tap away. Out of the way while searching. */}
      {!query.trim() && quickKeys.length > 0 && (
        <section aria-label="Quick keys" className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">Quick keys</h3>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {quickKeys.map((product) => (
              <Item
                key={product.id}
                variant="outline"
                size="xs"
                render={<button type="button" onClick={() => onPickProduct(product)} />}
                className={cn(
                  "w-24 shrink-0 flex-col flex-nowrap gap-1 bg-card text-center hover:bg-muted",
                  dimmed(product) && "opacity-50",
                )}
              >
                <ProductThumb name={product.name} imageUrl={product.imageUrl} className="size-12" />
                <ItemContent className="items-center gap-0.5">
                  <span className="line-clamp-2 text-xs font-medium leading-tight">{product.name}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatPriceRange(sellable(product).map((v) => v.price))}
                  </span>
                </ItemContent>
              </Item>
            ))}
          </div>
        </section>
      )}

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
              <Item
                key={product.id}
                variant="outline"
                size="xs"
                render={<button type="button" onClick={() => onPickProduct(product)} />}
                className={cn(
                  "flex-col flex-nowrap items-stretch bg-card text-left hover:bg-muted",
                  dimmed(product) && "opacity-50",
                )}
              >
                <ProductThumb name={product.name} imageUrl={product.imageUrl} className="aspect-square size-auto w-full text-lg" />
                <ItemContent className="min-w-0 gap-0.5 px-1">
                  <span className="line-clamp-2 text-sm font-medium leading-tight">{product.name}</span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {formatPriceRange(variants.map((v) => v.price))}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {variants.length > 1 && <Badge variant="secondary">{variants.length} options</Badge>}
                    {allOut && <Badge variant="destructive">Out of stock</Badge>}
                  </div>
                </ItemContent>
              </Item>
            );
          })}
        </div>
      )}

      {hasNextPage && (
        <div ref={end} className="flex justify-center py-2">
          {/* Loads by itself on scroll; the button is there if it doesn't (or for keyboard users). */}
          <Button variant="outline" size="sm" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
            {isFetchingNextPage && <Spinner data-icon="inline-start" />}
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
});
