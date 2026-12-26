import type { WeightUnit } from "./units";

export const CORE_EXERCISES = [
  "Deadlift",
  "Bench Press",
  "Back Squat",
  "Front Squat",
  "Strict Press",
  "Push Jerk",
] as const;

export const MAX_WEIGHT_KG = 10000;
export const MAX_REPS = 1000;
export const MAX_NAME_LENGTH = 100;

export const PERCENTAGE_STEPS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100] as const;

/** Standard olympic plate weights available in kg, heaviest first. */
export const PLATE_WEIGHTS_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

/** Standard olympic plate weights available in lb, heaviest first. */
export const PLATE_WEIGHTS_LB = [45, 35, 25, 10, 5, 2.5] as const;

export const PLATE_WEIGHTS_BY_UNIT: Record<WeightUnit, readonly number[]> = {
  kg: PLATE_WEIGHTS_KG,
  lb: PLATE_WEIGHTS_LB,
};

export const BARBELL_WEIGHT_KG = 20;
export const BARBELL_WEIGHT_LB = 45;

/** Bar weight options offered in the picker, keyed by unit. */
export const BAR_WEIGHT_OPTIONS_BY_UNIT: Record<WeightUnit, readonly number[]> = {
  kg: [15, 20],
  lb: [35, 45],
};

export const DEFAULT_BAR_WEIGHT_BY_UNIT: Record<WeightUnit, number> = {
  kg: BARBELL_WEIGHT_KG,
  lb: BARBELL_WEIGHT_LB,
};

/** IPF-standard plate colors, keyed by weight (kg). */
const PLATE_COLORS_KG: Record<number, string> = {
  25: "#dc2626",
  20: "#2563eb",
  15: "#eab308",
  10: "#16a34a",
  5: "#e5e7eb",
  2.5: "#9ca3af",
  1.25: "#6b7280",
};

/** Plate colors for lb plates, following the same color-by-size convention. */
const PLATE_COLORS_LB: Record<number, string> = {
  45: "#dc2626",
  35: "#2563eb",
  25: "#eab308",
  10: "#16a34a",
  5: "#e5e7eb",
  2.5: "#9ca3af",
};

export const PLATE_COLORS_BY_UNIT: Record<WeightUnit, Record<number, string>> = {
  kg: PLATE_COLORS_KG,
  lb: PLATE_COLORS_LB,
};

/** Relative plate diameter (px) for the barbell visualization, keyed by weight (kg). */
const PLATE_DIAMETERS_KG: Record<number, number> = {
  25: 96,
  20: 86,
  15: 78,
  10: 70,
  5: 58,
  2.5: 46,
  1.25: 38,
};

const PLATE_DIAMETERS_LB: Record<number, number> = {
  45: 96,
  35: 88,
  25: 78,
  10: 64,
  5: 54,
  2.5: 44,
};

export const PLATE_DIAMETERS_BY_UNIT: Record<WeightUnit, Record<number, number>> = {
  kg: PLATE_DIAMETERS_KG,
  lb: PLATE_DIAMETERS_LB,
};

/** Plate thickness (px) for the barbell visualization, keyed by weight (kg). */
const PLATE_THICKNESS_KG: Record<number, number> = {
  25: 16,
  20: 14,
  15: 13,
  10: 11,
  5: 9,
  2.5: 7,
  1.25: 6,
};

const PLATE_THICKNESS_LB: Record<number, number> = {
  45: 16,
  35: 14,
  25: 12,
  10: 9,
  5: 7,
  2.5: 6,
};

export const PLATE_THICKNESS_BY_UNIT: Record<WeightUnit, Record<number, number>> = {
  kg: PLATE_THICKNESS_KG,
  lb: PLATE_THICKNESS_LB,
};
