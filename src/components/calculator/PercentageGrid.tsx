import { Target, Trophy } from "lucide-react";
import { useWeightUnit } from "@/contexts/WeightUnitContext";
import { cn } from "@/lib/utils";
import type { PercentageRow } from "@/lib/percentages";
import type { PersonalRecord } from "@/hooks/usePersonalRecords";

const FONT_SIZE_CLASSES = {
  sm: "text-sm",
  md: "text-lg",
  lg: "text-2xl",
} as const;

export type FontSize = keyof typeof FONT_SIZE_CLASSES;

interface PercentageGridProps {
  rows: PercentageRow[];
  fontSize: FontSize;
  personalRecord?: PersonalRecord | null;
}

export function PercentageGrid({ rows, fontSize, personalRecord }: PercentageGridProps) {
  const { unit, toDisplay } = useWeightUnit();
  const hero = rows.find((row) => row.percentage === 100);
  const rest = rows.filter((row) => row.percentage !== 100);

  return (
    <div className="space-y-3">
      {hero && (
        <div className="hero-surface flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="icon-badge">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <span className="block text-sm font-medium text-muted-foreground">Your working weight</span>
              {personalRecord && (
                <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-warning">
                  <Trophy className="h-3 w-3" />
                  PR: {toDisplay(Number(personalRecord.weight))} {unit} × {personalRecord.reps}
                </span>
              )}
            </div>
          </div>
          <span className="gradient-text text-3xl font-extrabold tabular-nums sm:text-4xl">
            {toDisplay(hero.weight)} {unit}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rest.map((row) => (
          <div
            key={row.percentage}
            className="glass-card group relative flex flex-col items-center gap-1 overflow-hidden p-4 transition-transform hover:-translate-y-0.5 hover:shadow-card"
          >
            <span className="text-xs font-medium text-muted-foreground">{row.percentage}%</span>
            <span className={cn("font-bold tabular-nums", FONT_SIZE_CLASSES[fontSize])}>
              {toDisplay(row.weight)} {unit}
            </span>
            <span
              className="absolute inset-x-0 bottom-0 h-1 bg-gradient-primary opacity-70 transition-opacity group-hover:opacity-100"
              style={{ width: `${row.percentage}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
