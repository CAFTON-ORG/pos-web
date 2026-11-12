"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { typeLabel } from "@/features/locations/types";

/**
 * Where an employee works: a checkbox per active store and warehouse. None
 * ticked means the default location only. Hidden while the business has just
 * one location, since there's nothing to choose. Shared by Add and Edit employee.
 */
export function LocationAccessFieldset({
  value,
  onChange,
  idPrefix,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  idPrefix: string;
}) {
  const { data: locations } = useMyLocations();
  if (!locations || locations.length < 2) return null;
  const fallback = locations.find((l) => l.isDefault);

  return (
    <FieldSet>
      <FieldLegend variant="label">Works at</FieldLegend>
      <FieldDescription>
        {value.length === 0
          ? `None ticked: ${fallback?.name ?? "the default location"} only.`
          : "They can sell and handle stock only at the ticked locations."}
      </FieldDescription>
      {locations.map((location) => {
        const id = `${idPrefix}-location-${location.id}`;
        return (
          <Field key={location.id} orientation="horizontal">
            <Checkbox
              id={id}
              checked={value.includes(location.id)}
              onCheckedChange={(checked) =>
                onChange(checked ? [...value, location.id] : value.filter((v) => v !== location.id))
              }
            />
            <FieldContent>
              <FieldLabel htmlFor={id} className="font-normal">
                {location.name}
              </FieldLabel>
              <FieldDescription>
                {typeLabel(location.type)}
                {location.isDefault && " · default"}
              </FieldDescription>
            </FieldContent>
          </Field>
        );
      })}
    </FieldSet>
  );
}
