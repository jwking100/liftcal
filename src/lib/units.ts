export type WeightUnit = "kg" | "lb";

const LB_PER_KG = 2.2046226218;

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG;
}

/** Converts a canonical kg value to the given display unit, rounded to a sane increment. */
export function kgToDisplay(kg: number, unit: WeightUnit): number {
  if (unit === "kg") return Math.round(kg * 4) / 4;
  return Math.round(kgToLb(kg) * 2) / 2;
}

/** Converts a value entered in the given display unit back to canonical kg. */
export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : lbToKg(value);
}

export function maxWeightForUnit(maxKg: number, unit: WeightUnit): number {
  return unit === "kg" ? maxKg : Math.round(kgToLb(maxKg));
}
