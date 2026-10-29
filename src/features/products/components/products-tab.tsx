"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, MoreHorizontal, Package, Pencil, Plus, Tags } from "lucide-react";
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
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useSetProductStatus } from "../hooks/use-product-mutations";
import { useProducts } from "../hooks/use-products";
import { formatPriceRange, formatQuantity } from "../lib/format";
import type { CatalogStatus, Product } from "../types";
import { StockStatusBadge } from "./catalog-badges";
import { ALL_CATEGORIES, CatalogSearch, CategoryFilter, TablePagination } from "./catalog-toolbar";
import { ManageCategoriesDialog } from "./manage-categories-dialog";
import { ProductFormSheet } from "./product-form-sheet";
import { ProductThumb } from "./product-thumb";

export function ProductsTab() {
  const { canManageCatalog } = useCatalogAccess();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [status, setStatus] = useState<CatalogStatus>("ACTIVE");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());

  // Back to page 1 whenever the query changes (adjust-state-during-render).
  const filterKey = `${debouncedSearch}|${categoryId}|${status}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const { data, isLoading, isPlaceholderData } = useProducts({
    page,
    search: debouncedSearch || undefined,
    categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
    status,
  });

  // `null` = closed, `"new"` = adding, a product = editing it.
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const [managingCategories, setManagingCategories] = useState(false);
  const setProductStatus = useSetProductStatus();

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
  const filtered = !!debouncedSearch || categoryId !== ALL_CATEGORIES;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <CatalogSearch
          value={search}
          onChange={setSearch}
          placeholder="Search name, SKU or barcode"
          label="Search products"
        />
        <div className="flex flex-wrap items-center gap-2">
          <CategoryFilter value={categoryId} onChange={setCategoryId} />
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[status]}
            onValueChange={(value) => value[0] && setStatus(value[0] as CatalogStatus)}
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
          <div className="flex gap-2 lg:ml-auto">
            <Button variant="outline" onClick={() => setManagingCategories(true)}>
              <Tags data-icon="inline-start" />
              Categories
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus data-icon="inline-start" />
              Add product
            </Button>
          </div>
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
                  <TableHead className="text-xs text-muted-foreground">Product</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Variants</TableHead>
                  <TableHead className="text-right text-xs text-muted-foreground">Price</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Stock</TableHead>
                  {canManageCatalog && <TableHead className="w-0 text-xs text-muted-foreground">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    canManage={canManageCatalog}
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
            onPageChange={setPage}
          />
        </>
      )}

      <ProductFormSheet
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        product={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      {canManageCatalog && (
        <ManageCategoriesDialog open={managingCategories} onOpenChange={setManagingCategories} />
      )}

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
  onEdit,
  onArchive,
  onRestore,
}: {
  product: Product;
  canManage: boolean;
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
            <span className="truncate font-medium">{product.name}</span>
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
