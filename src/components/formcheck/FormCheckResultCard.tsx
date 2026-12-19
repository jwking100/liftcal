import { CheckCircle2, ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { FormCheckResult, RepRating } from "./types";

interface FormCheckResultCardProps {
  result: FormCheckResult;
}

const RATING_DOT: Record<RepRating, string> = {
  green: "bg-success",
  yellow: "bg-warning",
  red: "bg-destructive",
};

const RATING_LABEL: Record<RepRating, string> = {
  green: "Good rep",
  yellow: "Borderline",
  red: "No-rep",
};

function RatingDot({ rating }: { rating: RepRating }) {
  return (
    <span
      className={cn("mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full", RATING_DOT[rating])}
      title={RATING_LABEL[rating]}
      aria-label={RATING_LABEL[rating]}
    />
  );
}

export function FormCheckResultCard({ result }: FormCheckResultCardProps) {
  const counts = result.observations.reduce(
    (acc, o) => {
      acc[o.rating] += 1;
      return acc;
    },
    { green: 0, yellow: 0, red: 0 } as Record<RepRating, number>,
  );

  return (
    <div className="space-y-4">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.identifiedExercise && (
            <p className="text-sm">
              Identified exercise: <span className="font-medium">{result.identifiedExercise}</span>
            </p>
          )}
          <p className="text-sm text-muted-foreground">{result.summary}</p>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5">
              <RatingDot rating="green" /> {counts.green} good
            </span>
            <span className="flex items-center gap-1.5">
              <RatingDot rating="yellow" /> {counts.yellow} borderline
            </span>
            <span className="flex items-center gap-1.5">
              <RatingDot rating="red" /> {counts.red} no-rep
            </span>
          </div>

          {result.standard && (
            <p className="text-xs text-muted-foreground">
              Judged against: <span className="italic">{result.standard}</span>
            </p>
          )}
        </CardContent>
      </Card>

      {result.cues.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="h-4 w-4 text-primary" />
              Cues to try
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.cues.map((cue, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{cue}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.observations.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base">Frame-by-frame notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.observations.map((observation) => (
              <div key={observation.frame} className="flex items-start gap-3 text-sm">
                <RatingDot rating={observation.rating} />
                <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                  #{observation.frame}
                </span>
                <span className="text-muted-foreground">{observation.note}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
