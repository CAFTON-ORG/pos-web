"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { locationSchema, type LocationFormValues } from "../schemas/location.schema";
import { LOCATION_TYPES, type LocationType } from "../types";

/**
 * A location's details, submitted from the sheet's footer through `id`.
 * `typeLocked` explains why the type can't change (the default must be a store).
 */
export function LocationForm({
  id,
  defaultValues,
  onSubmit,
  onDirtyChange,
  serverError,
  typeLocked,
}: {
  id: string;
  defaultValues: LocationFormValues;
  onSubmit: (values: LocationFormValues) => void;
  onDirtyChange: (dirty: boolean) => void;
  serverError?: string | null;
  typeLocked?: string;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<LocationFormValues>({ resolver: zodResolver(locationSchema), defaultValues });

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  return (
    <form id={id} noValidate onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup className="gap-4">
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
          <FloatingLabelInput label="Name" autoFocus {...register("name")} error={errors.name?.message} />
          <FloatingLabelInput label="Code" className="uppercase" {...register("code")} error={errors.code?.message} />
        </div>

        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <FieldSet>
              <FieldLegend variant="label">Type</FieldLegend>
              <RadioGroup
                value={field.value}
                onValueChange={(value) => value && field.onChange(value as LocationType)}
                disabled={!!typeLocked}
                className="grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {LOCATION_TYPES.map((option) => {
                  const optionId = `${id}-type-${option.value}`;
                  return (
                    <FieldLabel key={option.value} htmlFor={optionId}>
                      <Field
                        orientation="horizontal"
                        data-disabled={typeLocked ? true : undefined}
                        className="items-start"
                      >
                        <FieldContent>
                          <FieldTitle>{option.label}</FieldTitle>
                          <FieldDescription className="text-xs">{option.description}</FieldDescription>
                        </FieldContent>
                        <RadioGroupItem value={option.value} id={optionId} ref={field.ref} />
                      </Field>
                    </FieldLabel>
                  );
                })}
              </RadioGroup>
              {typeLocked && <FieldDescription>{typeLocked}</FieldDescription>}
            </FieldSet>
          )}
        />

        <FloatingLabelInput label="Address" {...register("address")} error={errors.address?.message} />
        <FloatingLabelInput label="Phone" type="tel" {...register("phone")} error={errors.phone?.message} />
        {serverError && (
          <p role="alert" className="text-sm text-destructive">
            {serverError}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
