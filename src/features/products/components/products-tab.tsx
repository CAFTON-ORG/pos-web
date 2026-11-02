"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, MoreHorizontal, Package, Pencil, Pin, PinOff, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useSetPinned, useSetProductStatus } from "../hooks/use-product-mutations";
import { usePinnedProducts, useProducts } from "../hooks/use-products";
import { formatDateTime, formatPriceRange, formatQuantity } from "../lib/format";
import type { CatalogStatus, Product } from "../types";
import { StockStatusBadge } from "./catalog-badges";
import { ALL_CATEGORIES, CatalogSearch, CategoryFilter, SortableHead, TablePagination } from "./catalog-toolbar";
import { MAX_PINNED, PRODUCT_SORTS, type ProductSort, type SortDir } from "../services/products.service";
import { ProductFormSheet } from "./product-form-sheet";
import { ProductThumb } from "./product-thumb";

const STATUSES = ["ACTIVE", "ARCHIVED"] as const;
const DIRS = ["asc", "desc"] as const;

/** The catalog. Search, category, status, sort and page live in the URL (`q`, `category`, `status`, `sort`, `dir`, `page`). */
export function ProductsTab() {
  const { canManageCatalog } = useCatalogAccess();
  const { get, update } = useUrlState();
  const search = useUrlSearch("q", "page");
  const categoryId = get("category") ?? ALL_CATEGORIES;
  const status: CatalogStatus = pick(get("status"), STATUSES, "ACTIVE");
  const page = pageFrom(get("page"));
  const sort = pick(get("sort"), PRODUCT_SORTS, "name");
  const dir = pick(get("dir"), DIRS, "asc");
  // The default (name, A–Z) stays out of the URL.
  const sortBy = (next: ProductSort, nextDir: SortDir) =>
    update({
      sort: next === "name" ? null : next,
      dir: next === "name" && nextDir === "asc" ? null : nextDir,
      page: null,
    });

  const { data, isLoading, isPlaceholderData } = useProducts({
    page,
    search: search.value || undefined,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    status,
    sort,
    dir,
  });

  // `null` = closed, `"new"` = adding, a product = editing it. A link can open
  // the add form with `?new=1` (the dashboard's "Add product").
  const [editing, setEditing] = useState<Product | "new" | null>(() =>
    canManageCatalog && get("new") === "1" ? "new" : null,
  );
  // Then drop `new` from the URL, so Back or a refresh doesn't reopen it.
  const newParam = get("new");
  useEffect(() => {
    if (newParam) update({ new: null });
  }, [newParam, update]);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const setProductStatus = useSetProductStatus();
  const { data: pinned } = usePinnedProducts();
  const setPinned = useSetPinned();

  /** Adds the product to the end of the Register's quick keys, or takes it off. */
  function togglePinned(product: Product) {
    if (!pinned) return; // The whole list is sent back, so it has to be loaded first.
    const ids = pinned.map((p) => p.id);
    const adding = !ids.includes(product.id);
    if (adding && ids.length >= MAX_PINNED) {
      toast.error(`The Register has room for ${MAX_PINNED} quick keys. Take one off first.`);
      return;
    }
    setPinned.mutate(adding ? [...ids, product.id] : ids.filter((id) => id !== product.id), {
      onSuccess: () =>
        toast.success(adding ? `${product.name} is now a quick key on the Register.` : `${product.name} is off the Register's quick keys.`),
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't change the quick keys."),
    });
  }

  function restore(product: Product) {
    setProductStatus.mutate(
      { id: product.id, status: "ACTIVE" },
      {
        onSuccess: () => toast.success(`${product.name} is back in the catalog.`),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't restore the product."),
      },
    );
  }

  function confirmArchive() {
    if (!archiving) return;
    const product = archiving;
    setProductStatus.mutate(
      { id: product.id, status: "ARCHIVED" },
      {
        onSuccess: () => {
          toast.success(`${product.name} archived.`);
          setArchiving(null);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't archive the product."),
      },
    );
  }

  const products = data?.items ?? [];
  const filtered = !!search.value || categoryId !== ALL_CATEGORIES;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <CatalogSearch
          value={search.text}
          onChange={search.setText}
          placeholder="Search name, SKU or barcode"
          label="Search products"
        />
        <div className="flex flex-wrap items-center gap-2">
          <CategoryFilter
            value={categoryId}
            onChange={(next) => update({ category: next === ALL_CATEGORIES ? null : next, page: null })}
          />
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[status]}
            onValueChange={(value) => value[0] && update({ status: value[0] === "ACTIVE" ? null : value[0], page: null })}
            aria-label="Product status"
          >
            <ToggleGroupItem value="ACTIVE" className="px-3">
              Active
            </ToggleGroupItem>
            <ToggleGroupItem value="ARCHIVED" className="px-3">
              Archived
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {canManageCatalog && (
          <Button className="lg:ml-auto" onClick={() => setEditing("new")}>
            <Plus data-icon="inline-start" />
            Add product
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Package />
            </EmptyMedia>
            <EmptyTitle>
              {filtered ? "No products match" : status === "ARCHIVED" ? "Nothing archived" : "No products yet"}
            </EmptyTitle>
            <EmptyDescription>
              {filtered
                ? "Try another name, SKU or category."
                : status === "ARCHIVED"
                  ? "Products you archive show up here, ready to restore."
                  : "Add the first item you sell. Give it variants for sizes, colors or packs."}
            </EmptyDescription>
          </EmptyHeader>
          {!filtered && status === "ACTIVE" && canManageCatalog && (
            <EmptyContent>
              <Button onClick={() => setEditing("new")}>
                <Plus data-icon="inline-start" />
                Add product
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <>
          <div
            className="overflow-x-auto rounded-xl border"
            style={{ opacity: isPlaceholderData ? 0.6 : 1, transition: "opacity 150ms" }}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <SortableHead column="name" label="Product" sort={sort} dir={dir} onSort={sortBy} />
                  <TableHead className="text-xs text-muted-foreground">Variants</TableHead>
                  <SortableHead column="price" label="Price" sort={sort} dir={dir} onSort={sortBy} className="text-right" />
                  <TableHead className="text-xs text-muted-foreground">Stock</TableHead>
                  <SortableHead
                    column="updated"
                    label="Updated"
                    sort={sort}
                    dir={dir}
                    onSort={sortBy}
                    firstDir="desc"
                    className="hidden md:table-cell"
                  />
                  {canManageCatalog && <TableHead className="w-0 text-xs text-muted-foreground">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    canManage={canManageCatalog}
                    pinning={!pinned || setPinned.isPending}
                    onTogglePinned={() => togglePinned(product)}
                    onEdit={() => setEditing(product)}
                    onArchive={() => setArchiving(product)}
                    onRestore={() => restore(product)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={page}
            total={data!.total}
            pageSize={data!.pageSize}
            noun={["product", "products"]}
            busy={isPlaceholderData}
            onPageChange={(next) => update({ page: next === 1 ? null : next }, { push: true })}
          />
        </>
      )}

      <ProductFormSheet
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        product={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <AlertDialog open={!!archiving} onOpenChange={(open) => !open && setArchiving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiving?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from the catalog and the inventory list. Its stock history stays, and you can restore it
              from the Archived filter at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={setProductStatus.isPending} onClick={confirmArchive}>
              {setProductStatus.isPending ? "Archiving…" : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ProductRow({
  product,
  canManage,
  pinning,
  onTogglePinned,
  onEdit,
  onArchive,
  onRestore,
}: {
  product: Product;
  canManage: boolean;
  /** The quick keys are loading or being saved. */
  pinning: boolean;
  onTogglePinned: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
}) {
  const variants = product.variants.filter((v) => v.status === "ACTIVE");

  return (
    <TableRow>
      <TableCell className="py-3">
        <div className="flex items-center gap-3">
          <ProductThumb name={product.name} imageUrl={product.imageUrl} />
          <div className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-medium">{product.name}</span>
              {product.pinnedOrder !== null && (
                <Pin className="size-3.5 shrink-0 text-muted-foreground" aria-label="Quick key on the Register" />
              )}
            </span>
            <span className="truncate text-xs text-muted-foreground">{product.category?.name ?? "Uncategorized"}</span>
          </div>
        </div>
      </TableCell>
      <TableCell className="max-w-64 py-3">
        <div className="flex flex-col">
          <span className="truncate">{variants.map((v) => v.name).join(" · ")}</span>
          <span className="text-xs text-muted-foreground">
            {variants.length === 1 ? `Sold per ${variants[0].unit.name.toLowerCase()}` : `${variants.length} variants`}
          </span>
        </div>
      </TableCell>
      <TableCell className="py-3 text-right tabular-nums">{formatPriceRange(variants.map((v) => v.price))}</TableCell>
      <TableCell className="py-3">
        <StockSummary product={product} />
      </TableCell>
      <TableCell className="hidden py-3 text-xs text-muted-foreground md:table-cell">
        {formatDateTime(product.updatedAt)}
      </TableCell>
      {canManage && (
        <TableCell className="py-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${product.name}`} className="text-muted-foreground" />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={onEdit}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
                {product.status === "ACTIVE" && (
                  <DropdownMenuItem onClick={onTogglePinned} disabled={pinning}>
                    {product.pinnedOrder !== null ? <PinOff /> : <Pin />}
                    {product.pinnedOrder !== null ? "Off the Register" : "Show on Register"}
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {product.status === "ACTIVE" ? (
                  <DropdownMenuItem variant="destructive" onClick={onArchive}>
                    <Archive />
                    Archive
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={onRestore}>
                    <ArchiveRestore />
                    Restore
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      )}
    </TableRow>
  );
}

/** One line per product: the quantity when there's a single tracked variant,
 * otherwise a count, plus the most urgent stock status among its variants. */
function StockSummary({ product }: { product: Product }) {
  const tracked = product.variants.filter((v) => v.status === "ACTIVE" && v.stock);
  if (tracked.length === 0) return <span className="text-sm text-muted-foreground">Not tracked</span>;

  const states = tracked.map((v) => {
    const quantity = Number(v.stock!.quantity);
    const threshold = v.stock!.lowStockThreshold === null ? null : Number(v.stock!.lowStockThreshold);
    return { isOut: quantity <= 0, isLow: quantity > 0 && threshold !== null && quantity <= threshold };
  });
  const outCount = states.filter((s) => s.isOut).length;
  const lowCount = states.filter((s) => s.isLow).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm tabular-nums">
        {tracked.length === 1 ? formatQuantity(tracked[0].stock!.quantity, tracked[0].unit) : `${tracked.length} tracked`}
      </span>
      <StockStatusBadge isOut={outCount > 0} isLow={lowCount > 0} />
    </div>
  );
}
