import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { useWeightUnit } from "@/contexts/WeightUnitContext";
import { maxWeightForUnit } from "@/lib/units";
import { MAX_WEIGHT_KG } from "@/lib/constants";

interface WeightInputProps<T extends FieldValues> {
  id: string;
  control: Control<T>;
  name: Path<T>;
}

/**
 * A weight <Input> bound to a react-hook-form field that always holds a
 * canonical kg value, displayed and edited in whatever unit the user has
 * selected.
 */
export function WeightInput<T extends FieldValues>({ id, control, name }: WeightInputProps<T>) {
  const { unit, toDisplay, fromDisplay } = useWeightUnit();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          max={maxWeightForUnit(MAX_WEIGHT_KG, unit)}
          value={Number.isFinite(field.value) ? toDisplay(field.value) : ""}
          onChange={(e) => {
            const raw = e.target.valueAsNumber;
            field.onChange(Number.isNaN(raw) ? NaN : fromDisplay(raw));
          }}
          onBlur={field.onBlur}
        />
      )}
    />
  );
}
