import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { kgToDisplay, displayToKg, type WeightUnit } from "@/lib/units";

interface WeightUnitContextValue {
  unit: WeightUnit;
  setUnit: (unit: WeightUnit) => void;
  /** Converts a canonical kg value to the active display unit, rounded to a sane increment. */
  toDisplay: (kg: number) => number;
  /** Converts a value entered in the active display unit back to canonical kg. */
  fromDisplay: (value: number) => number;
}

const WeightUnitContext = createContext<WeightUnitContextValue | null>(null);

export function WeightUnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnit] = useLocalStorage<WeightUnit>("liftcal:unit", "kg");

  const value = useMemo<WeightUnitContextValue>(
    () => ({
      unit,
      setUnit,
      toDisplay: (kg: number) => kgToDisplay(kg, unit),
      fromDisplay: (value: number) => displayToKg(value, unit),
    }),
    [unit, setUnit],
  );

  return <WeightUnitContext.Provider value={value}>{children}</WeightUnitContext.Provider>;
}

export function useWeightUnit() {
  const ctx = useContext(WeightUnitContext);
  if (!ctx) throw new Error("useWeightUnit must be used within a WeightUnitProvider");
  return ctx;
}
