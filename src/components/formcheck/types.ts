interface FormCheckObservation {
  frame: number;
  note: string;
}

export interface FormCheckResult {
  summary: string;
  observations: FormCheckObservation[];
  cues: string[];
}
