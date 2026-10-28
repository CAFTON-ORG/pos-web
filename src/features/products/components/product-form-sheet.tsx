"use client";

import { useRef } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ApiError } from "@/lib/api/client";
import { useSaveProduct } from "../hooks/use-product-mutations";
import { useCategories, useUnits } from "../hooks/use-products";
import { formatQuantity } from "../lib/format";
import {
  emptyProductForm,
  emptyVariant,
  formToInput,
  makeProductSchema,
  productToForm,
  UNCATEGORIZED,
  type ProductFormValues,
  type VariantFormValues,
} from "../schemas/product.schema";
import type { Product, ProductVariant, Unit } from "../types";
import { ProductThumb } from "./product-thumb";

/** Add a product (`product === "new"`) or edit one. Closed when `product` is null. */
export function ProductFormSheet({
  product,
  onOpenChange,
}: {
  product: Product | "new" | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isNew = product === "new";
  const existing = product && product !== "new" ? product : null;
  const { data: units = [] } = useUnits();
  const { data: categories = [] } = useCategories();
  const saveProduct = useSaveProduct();
  const fileInput = useRef<HTMLInputElement>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(makeProductSchema(units)),
    defaultValues: existing ? productToForm(existing) : emptyProductForm,
  });
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });
  const name = useWatch({ control, name: "name" });
  const imageUrl = useWatch({ control, name: "imageUrl" });

  const categoryItems = [
    { value: UNCATEGORIZED, label: "Uncategorized" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  function pickImage(file: File | undefined) {
    if (!file) return;
    // Mock only: the photo stays in this browser. The real flow uploads to
    // POST /api/admin/files and keeps the returned File id.
    setValue("imageUrl", URL.createObjectURL(file), { shouldDirty: true });
  }

  const onSubmit = handleSubmit((values) => {
    saveProduct.mutate(
      { id: existing?.id, input: formToInput(values) },
      {
        onSuccess: (saved) => {
          toast.success(isNew ? `${saved.name} added.` : `${saved.name} saved.`);
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the product."),
      },
    );
  });

  return (
    <Sheet open={!!product} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle>{isNew ? "Add a product" : `Edit ${existing?.name}`}</SheetTitle>
          <SheetDescription>
            A product can have several variants: sizes, colors, packs, or the same item sold by weight.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto p-6">
            <FieldGroup>
              <Field orientation="horizontal">
                <ProductThumb name={name || "New product"} imageUrl={imageUrl} className="size-16 text-base" />
                <FieldContent>
                  <FieldLabel>Photo</FieldLabel>
                  <FieldDescription>JPEG, PNG or WebP, up to 5 MB. Shown at the register and in lists.</FieldDescription>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
                      <ImagePlus data-icon="inline-start" />
                      {imageUrl ? "Replace" : "Upload"}
                    </Button>
                    {imageUrl && (
                      <Button type="button" size="sm" variant="ghost" onClick={() => setValue("imageUrl", null)}>
                        Remove
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(event) => pickImage(event.target.files?.[0])}
                  />
                </FieldContent>
              </Field>

              <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor="product-name">Name</FieldLabel>
                <Input
                  id="product-name"
                  autoFocus
                  placeholder="Jasmine Rice"
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
                <FieldError errors={[errors.name]} />
              </Field>

              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="product-category">Category</FieldLabel>
                    <Select items={categoryItems} value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                      <SelectTrigger id="product-category" ref={field.ref} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {categoryItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />

              <Field data-invalid={!!errors.description}>
                <FieldLabel htmlFor="product-description">Description</FieldLabel>
                <Textarea
                  id="product-description"
                  rows={2}
                  placeholder="Optional. What staff should know about it."
                  aria-invalid={!!errors.description}
                  {...register("description")}
                />
                <FieldError errors={[errors.description]} />
              </Field>

              <Separator />

              <FieldSet>
                <FieldLegend>Variants</FieldLegend>
                <FieldDescription>
                  Price, cost and stock are kept per variant. A plain item has one variant called &quot;Regular&quot;.
                </FieldDescription>
                <div className="flex flex-col gap-4">
                  {fields.map((field, index) => (
                    <VariantFields
                      key={field.id}
                      index={index}
                      control={control}
                      register={register}
                      units={units}
                      errors={errors.variants?.[index]}
                      savedVariants={existing?.variants ?? []}
                      canRemove={fields.length > 1}
                      onRemove={() => remove(index)}
                    />
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="self-start"
                  onClick={() => append(emptyVariant("unit_pc", ""))}
                >
                  <Plus data-icon="inline-start" />
                  Add variant
                </Button>
                <FieldError errors={[errors.variants?.root ?? errors.variants]} />
              </FieldSet>
            </FieldGroup>
          </div>

          <SheetFooter className="flex-row justify-end border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveProduct.isPending}>
              {saveProduct.isPending ? "Saving…" : isNew ? "Add product" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function VariantFields({
  index,
  control,
  register,
  units,
  errors,
  savedVariants,
  canRemove,
  onRemove,
}: {
  index: number;
  control: Control<ProductFormValues>;
  register: UseFormRegister<ProductFormValues>;
  units: Unit[];
  errors: FieldErrors<VariantFormValues> | undefined;
  savedVariants: ProductVariant[];
  canRemove: boolean;
  onRemove: () => void;
}) {
  const variantId = useWatch({ control, name: `variants.${index}.variantId` });
  const unitId = useWatch({ control, name: `variants.${index}.unitId` });
  const trackStock = useWatch({ control, name: `variants.${index}.trackStock` });
  const unit = units.find((u) => u.id === unitId);
  // A saved variant that was already tracked shows its stock instead of an opening-stock field.
  const saved = savedVariants.find((v) => v.id === variantId);
  const unitItems = units.map((u) => ({ value: u.id, label: `${u.name} (${u.symbol})` }));
  const id = (field: string) => `variant-${index}-${field}`;

  return (
    <div className="flex flex-col gap-4 rounded-xl border p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Variant {index + 1}</span>
        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove variant ${index + 1}`}
            className="text-muted-foreground"
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        )}
      </div>

      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={!!errors?.name}>
          <FieldLabel htmlFor={id("name")}>Name</FieldLabel>
          <Input id={id("name")} placeholder="16oz, Black / M, Per kilo" aria-invalid={!!errors?.name} {...register(`variants.${index}.name`)} />
          <FieldError errors={[errors?.name]} />
        </Field>

        <Controller
          control={control}
          name={`variants.${index}.unitId`}
          render={({ field }) => (
            <Field data-invalid={!!errors?.unitId}>
              <FieldLabel htmlFor={id("unit")}>Sold per</FieldLabel>
              <Select items={unitItems} value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                <SelectTrigger id={id("unit")} ref={field.ref} className="w-full" aria-invalid={!!errors?.unitId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {unitItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError errors={[errors?.unitId]} />
            </Field>
          )}
        />

        <Field data-invalid={!!errors?.price}>
          <FieldLabel htmlFor={id("price")}>Selling price</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>₱</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id={id("price")}
              inputMode="decimal"
              placeholder="0.00"
              aria-invalid={!!errors?.price}
              {...register(`variants.${index}.price`)}
            />
            {unit && (
              <InputGroupAddon align="inline-end">
                <InputGroupText>/ {unit.symbol}</InputGroupText>
              </InputGroupAddon>
            )}
          </InputGroup>
          <FieldError errors={[errors?.price]} />
        </Field>

        <Field data-invalid={!!errors?.cost}>
          <FieldLabel htmlFor={id("cost")}>Cost price</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>₱</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id={id("cost")}
              inputMode="decimal"
              placeholder="Optional"
              aria-invalid={!!errors?.cost}
              {...register(`variants.${index}.cost`)}
            />
            {unit && (
              <InputGroupAddon align="inline-end">
                <InputGroupText>/ {unit.symbol}</InputGroupText>
              </InputGroupAddon>
            )}
          </InputGroup>
          <FieldDescription>What you pay. Only people allowed to see costs see it.</FieldDescription>
          <FieldError errors={[errors?.cost]} />
        </Field>

        <Field data-invalid={!!errors?.sku}>
          <FieldLabel htmlFor={id("sku")}>SKU</FieldLabel>
          <Input id={id("sku")} placeholder="Optional" aria-invalid={!!errors?.sku} {...register(`variants.${index}.sku`)} />
          <FieldError errors={[errors?.sku]} />
        </Field>

        <Field data-invalid={!!errors?.barcode}>
          <FieldLabel htmlFor={id("barcode")}>Barcode</FieldLabel>
          <Input
            id={id("barcode")}
            inputMode="numeric"
            placeholder="Optional"
            aria-invalid={!!errors?.barcode}
            {...register(`variants.${index}.barcode`)}
          />
          <FieldError errors={[errors?.barcode]} />
        </Field>
      </FieldGroup>

      <Controller
        control={control}
        name={`variants.${index}.trackStock`}
        render={({ field }) => (
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={id("track")}>Track stock</FieldLabel>
              <FieldDescription>Turn off for made-to-order items and services.</FieldDescription>
            </FieldContent>
            <Switch id={id("track")} checked={field.value} onCheckedChange={field.onChange} />
          </Field>
        )}
      />

      {trackStock && (
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          {saved?.stock ? (
            <Field>
              <FieldLabel>On hand</FieldLabel>
              <p className="text-sm tabular-nums">{formatQuantity(saved.stock.quantity, saved.unit)}</p>
              <FieldDescription>Change stock from the Inventory tab, so every change is logged.</FieldDescription>
            </Field>
          ) : (
            <Field data-invalid={!!errors?.initialStock}>
              <FieldLabel htmlFor={id("initial")}>Opening stock</FieldLabel>
              <QuantityInput
                id={id("initial")}
                unit={unit}
                invalid={!!errors?.initialStock}
                {...register(`variants.${index}.initialStock`)}
              />
              <FieldError errors={[errors?.initialStock]} />
            </Field>
          )}
          <Field data-invalid={!!errors?.lowStockThreshold}>
            <FieldLabel htmlFor={id("low")}>Low-stock alert at</FieldLabel>
            <QuantityInput
              id={id("low")}
              unit={unit}
              invalid={!!errors?.lowStockThreshold}
              {...register(`variants.${index}.lowStockThreshold`)}
            />
            <FieldError errors={[errors?.lowStockThreshold]} />
          </Field>
        </FieldGroup>
      )}
    </div>
  );
}

function QuantityInput({
  unit,
  invalid,
  ...props
}: React.ComponentProps<typeof InputGroupInput> & { unit: Unit | undefined; invalid: boolean }) {
  return (
    <InputGroup>
      <InputGroupInput inputMode="decimal" placeholder={unit?.precision ? "0.000".slice(0, 2 + unit.precision) : "0"} aria-invalid={invalid} {...props} />
      {unit && (
        <InputGroupAddon align="inline-end">
          <InputGroupText>{unit.symbol}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
