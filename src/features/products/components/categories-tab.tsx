"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, Check, MoreHorizontal, Pencil, Plus, Tags, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { pageFrom, pick, useUrlSearch, useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api/client";
import { useCatalogAccess } from "../hooks/use-catalog-access";
import { useCreateCategory, useUpdateCategory } from "../hooks/use-product-mutations";
import { useCategoryPage } from "../hooks/use-products";
import type { Category } from "../types";
import { CatalogSearch, TablePagination } from "./catalog-toolbar";

const MAX_NAME = 60;
const STATUSES = ["ACTIVE", "ARCHIVED"] as const;

function nameProblem(name: string) {
  if (!name.trim()) return "Give the category a name.";
  if (name.trim().length > MAX_NAME) return `Keep it under ${MAX_NAME} characters.`;
  return null;
}

const errorMessage = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

/**
 * The categories products are filed under. Everyone can browse; admins add,
 * rename, archive and restore. Search, status and page live in the URL
 * (`cq`, `cstatus`, `cpage`).
 */
export function CategoriesTab({ onShowProducts }: { onShowProducts: (categoryId: string) => void }) {
  const { canManageCatalog } = useCatalogAccess();
  const { get, update } = useUrlState();
  const search = useUrlSearch("cq", "cpage");
  const status = pick(get("cstatus"), STATUSES, "ACTIVE");
  const page = pageFrom(get("cpage"));
  const [adding, setAdding] = useState(false);

  const { data, isLoading, isPlaceholderData } = useCategoryPage({
    status,
    search: search.value || undefined,
    page,
  });
  const categories = data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <CatalogSearch
          value={search.text}
          onChange={search.setText}
          placeholder="Search categories"
          label="Search categories"
        />
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[status]}
          onValueChange={(value) =>
            value[0] && update({ cstatus: value[0] === "ACTIVE" ? null : value[0], cpage: null })
          }
          aria-label="Category status"
        >
          <ToggleGroupItem value="ACTIVE" className="px-3">
            Active
          </ToggleGroupItem>
          <ToggleGroupItem value="ARCHIVED" className="px-3">
            Archived
          </ToggleGroupItem>
        </ToggleGroup>
        {canManageCatalog && (
          <Button className="lg:ml-auto" onClick={() => setAdding(true)}>
            <Plus data-icon="inline-start" />
            Add category
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Tags />
            </EmptyMedia>
            <EmptyTitle>
              {search.value ? "No categories match" : status === "ARCHIVED" ? "Nothing archived" : "No categories yet"}
            </EmptyTitle>
            <EmptyDescription>
              {search.value
                ? "Try another name."
                : status === "ARCHIVED"
                  ? "Categories you archive show up here, ready to restore."
                  : canManageCatalog
                    ? "Group products like Beverages or Bakery to filter them and see sales by category."
                    : "An admin hasn't set up categories yet."}
            </EmptyDescription>
          </EmptyHeader>
          {!search.value && status === "ACTIVE" && canManageCatalog && (
            <EmptyContent>
              <Button onClick={() => setAdding(true)}>
                <Plus data-icon="inline-start" />
                Add category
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
                  <TableHead className="text-xs text-muted-foreground">Category</TableHead>
                  <TableHead className="text-right text-xs text-muted-foreground">Active products</TableHead>
                  {canManageCatalog && <TableHead className="w-0 text-xs text-muted-foreground">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    canManage={canManageCatalog}
                    onShowProducts={() => onShowProducts(category.id)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={page}
            total={data!.total}
            pageSize={data!.pageSize}
            noun={["category", "categories"]}
            busy={isPlaceholderData}
            onPageChange={(next) => update({ cpage: next === 1 ? null : next }, { push: true })}
          />
        </>
      )}

      <AddCategoryDialog key={String(adding)} open={adding} onOpenChange={setAdding} />
    </div>
  );
}

function CategoryRow({
  category,
  canManage,
  onShowProducts,
}: {
  category: Category;
  canManage: boolean;
  onShowProducts: () => void;
}) {
  const updateCategory = useUpdateCategory();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const problem = nameProblem(name);
  const archived = category.status === "ARCHIVED";
  // pos-api refuses this too; disabling just says why up front.
  const hasProducts = category.productCount > 0;

  function rename(event: React.FormEvent) {
    event.preventDefault();
    if (problem) return;
    if (name.trim() === category.name) return setEditing(false);
    updateCategory.mutate(
      { id: category.id, input: { name: name.trim() } },
      {
        onSuccess: () => {
          toast.success("Category renamed.");
          setEditing(false);
        },
        onError: (error) => toast.error(errorMessage(error, "Couldn't rename the category.")),
      },
    );
  }

  function setArchived(value: boolean) {
    updateCategory.mutate(
      { id: category.id, input: { status: value ? "ARCHIVED" : "ACTIVE" } },
      {
        onSuccess: () => toast.success(value ? `${category.name} archived.` : `${category.name} restored.`),
        onError: (error) => toast.error(errorMessage(error, "Couldn't update the category.")),
      },
    );
  }

  const cancelRename = () => {
    setName(category.name);
    setEditing(false);
  };

  return (
    <TableRow>
      <TableCell className="py-3">
        {editing ? (
          <form onSubmit={rename} noValidate className="flex max-w-sm items-center gap-2">
            <Input
              aria-label={`Rename ${category.name}`}
              value={name}
              autoFocus
              aria-invalid={!!problem}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && (event.stopPropagation(), cancelRename())}
            />
            <Button type="submit" size="icon-sm" aria-label="Save name" disabled={!!problem || updateCategory.isPending}>
              <Check />
            </Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel rename" onClick={cancelRename}>
              <X />
            </Button>
          </form>
        ) : (
          <span className="font-medium">{category.name}</span>
        )}
      </TableCell>
      <TableCell className="py-3 text-right tabular-nums">
        {archived ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={onShowProducts}
            aria-label={`Show the ${category.productCount} products in ${category.name}`}
          >
            {category.productCount}
          </Button>
        )}
      </TableCell>
      {canManage && (
        <TableCell className="py-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${category.name}`}
                  className="text-muted-foreground"
                />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                {archived ? (
                  <DropdownMenuItem onClick={() => setArchived(false)}>
                    <ArchiveRestore />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => setEditing(true)}>
                      <Pencil />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={hasProducts}
                      onClick={() => setArchived(true)}
                    >
                      <Archive />
                      {hasProducts ? "Archive (move its products first)" : "Archive"}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      )}
    </TableRow>
  );
}

function AddCategoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const createCategory = useCreateCategory();
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const problem = nameProblem(name);

  function add(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (problem) return;
    createCategory.mutate(name.trim(), {
      onSuccess: (category) => {
        toast.success(`${category.name} added.`);
        onOpenChange(false);
      },
      onError: (error) => toast.error(errorMessage(error, "Couldn't add the category.")),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Add a category</DialogTitle>
          <DialogDescription>Products can be filed under it from the product form.</DialogDescription>
        </DialogHeader>
        <form onSubmit={add} noValidate className="contents">
          <DialogBody>
            <Field data-invalid={submitted && !!problem}>
              <FieldLabel htmlFor="new-category">Name</FieldLabel>
              <Input
                id="new-category"
                autoFocus
                placeholder="Beverages"
                maxLength={MAX_NAME + 20}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              {submitted && problem && <FieldError>{problem}</FieldError>}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createCategory.isPending}>
              {createCategory.isPending ? "Adding…" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

