"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, ArchiveRestore, Check, ChevronLeft, ChevronRight, Pencil, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ApiError } from "@/lib/api/client";
import { useCreateCategory, useUpdateCategory } from "../hooks/use-product-mutations";
import { useCategoryPage } from "../hooks/use-products";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { CatalogStatus, Category } from "../types";

const MAX_NAME = 60;

function nameProblem(name: string) {
  if (!name.trim()) return "Give the category a name.";
  if (name.trim().length > MAX_NAME) return `Keep it under ${MAX_NAME} characters.`;
  return null;
}

const errorMessage = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

/** Admin only: add, rename, archive and restore the categories products are filed under. */
export function ManageCategoriesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [status, setStatus] = useState<CatalogStatus>("ACTIVE");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const { data, isLoading } = useCategoryPage({ status, search: debouncedSearch || undefined, page });
  const categories = data?.items ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const createCategory = useCreateCategory();
  const [newName, setNewName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const newNameProblem = nameProblem(newName);

  function add(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (newNameProblem) return;
    createCategory.mutate(newName.trim(), {
      onSuccess: (category) => {
        toast.success(`${category.name} added.`);
        setNewName("");
        setSubmitted(false);
      },
      onError: (error) => toast.error(errorMessage(error, "Couldn't add the category.")),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>
            Group products for filtering and reports. Archived categories are hidden, and can be restored any time.
          </DialogDescription>
        </DialogHeader>

        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[status]}
          onValueChange={(value) => {
            if (!value[0]) return;
            setStatus(value[0] as CatalogStatus);
            setPage(1);
          }}
          aria-label="Category status"
        >
          <ToggleGroupItem value="ACTIVE" className="px-3">
            Active
          </ToggleGroupItem>
          <ToggleGroupItem value="ARCHIVED" className="px-3">
            Archived
          </ToggleGroupItem>
        </ToggleGroup>

        {status === "ACTIVE" && (
          <form onSubmit={add} noValidate className="flex flex-col gap-1">
            <div className="flex gap-2">
              <Input
                aria-label="New category name"
                placeholder="New category, like Beverages"
                value={newName}
                maxLength={MAX_NAME + 20}
                aria-invalid={submitted && !!newNameProblem}
                onChange={(event) => setNewName(event.target.value)}
              />
              <Button type="submit" disabled={createCategory.isPending}>
                <Plus data-icon="inline-start" />
                Add
              </Button>
            </div>
            {submitted && newNameProblem && <p className="text-xs text-destructive">{newNameProblem}</p>}
          </form>
        )}

        <Input
          aria-label="Search categories"
          placeholder="Search categories"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />

        <div className="flex max-h-80 flex-col overflow-y-auto rounded-md border">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-2 h-8" />)
          ) : categories.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {debouncedSearch
                ? `No categories match "${debouncedSearch}".`
                : status === "ACTIVE"
                  ? "No categories yet. Add your first one above."
                  : "Nothing archived."}
            </p>
          ) : (
            categories.map((category) => <CategoryRow key={category.id} category={category} />)
          )}
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
            <Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft />
            </Button>
            Page {page} of {pages}
            <Button size="icon-sm" variant="outline" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              <ChevronRight />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryRow({ category }: { category: Category }) {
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

  if (editing) {
    return (
      <form onSubmit={rename} noValidate className="flex items-center gap-2 border-b p-2 last:border-b-0">
        <Input
          aria-label={`Rename ${category.name}`}
          value={name}
          autoFocus
          aria-invalid={!!problem}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && (event.stopPropagation(), setEditing(false))}
        />
        <Button type="submit" size="icon-sm" aria-label="Save name" disabled={!!problem || updateCategory.isPending}>
          <Check />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Cancel rename"
          onClick={() => {
            setName(category.name);
            setEditing(false);
          }}
        >
          <X />
        </Button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-2 border-b px-3 py-2 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{category.name}</span>
        {!archived && (
          <span className="text-xs text-muted-foreground">
            {category.productCount === 1 ? "1 product" : `${category.productCount} products`}
          </span>
        )}
      </div>
      {archived ? (
        <Button size="sm" variant="ghost" disabled={updateCategory.isPending} onClick={() => setArchived(false)}>
          <ArchiveRestore data-icon="inline-start" />
          Restore
        </Button>
      ) : (
        <>
          <Button size="icon-sm" variant="ghost" aria-label={`Rename ${category.name}`} onClick={() => setEditing(true)}>
            <Pencil />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Archive ${category.name}`}
            title={hasProducts ? "Move or archive its products first." : "Archive"}
            disabled={hasProducts || updateCategory.isPending}
            onClick={() => setArchived(true)}
          >
            <Archive />
          </Button>
        </>
      )}
    </div>
  );
}
