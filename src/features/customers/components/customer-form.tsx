"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { customerSchema, type CustomerFormValues } from "../schemas/customer.schema";

/** A customer's details, submitted from the sheet's footer through `id`. */
export function CustomerForm({
  id,
  defaultValues,
  onSubmit,
  onDirtyChange,
  serverError,
}: {
  id: string;
  defaultValues: CustomerFormValues;
  onSubmit: (values: CustomerFormValues) => void;
  onDirtyChange: (dirty: boolean) => void;
  serverError?: string | null;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CustomerFormValues>({ resolver: zodResolver(customerSchema), defaultValues });

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  return (
    <form id={id} noValidate onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup className="gap-4">
        <FloatingLabelInput label="Name" autoFocus {...register("name")} error={errors.name?.message} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FloatingLabelInput label="Phone" type="tel" {...register("phone")} error={errors.phone?.message} />
          <FloatingLabelInput label="Email" type="email" {...register("email")} error={errors.email?.message} />
        </div>
        <FloatingLabelInput label="Address" {...register("address")} error={errors.address?.message} />
        <FloatingLabelInput label="TIN (for invoices)" {...register("tin")} error={errors.tin?.message} />
        <Field data-invalid={!!errors.notes || undefined}>
          <FieldLabel htmlFor={`${id}-notes`}>Notes</FieldLabel>
          <Textarea
            id={`${id}-notes`}
            rows={3}
            placeholder="Preferences, allergies, how they like to be contacted…"
            aria-invalid={!!errors.notes}
            {...register("notes")}
          />
          <FieldError>{errors.notes?.message}</FieldError>
        </Field>
        {serverError && (
          <p role="alert" className="text-sm text-destructive">
            {serverError}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
