export type RepRating = "green" | "yellow" | "red";

interface FormCheckObservation {
  frame: number;
  rating: RepRating;
  note: string;
}

export interface FormCheckResult {
  summary: string;
  observations: FormCheckObservation[];
  cues: string[];
  standard?: string;
  identifiedExercise?: string;
}

export interface FormCheckNeedsExercise {
  needsExercise: true;
  suggestedExercise?: string;
  reason?: string;
}
