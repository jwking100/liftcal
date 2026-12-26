import { useState } from "react";
import { ALargeSmall, Calculator as CalculatorIcon, Percent } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ExerciseSelect } from "@/components/ExerciseSelect";
import { useCustomExercises } from "@/hooks/useCustomExercises";
import { useWorkingWeight } from "@/hooks/useWorkingWeight";
import { usePersonalRecords } from "@/hooks/usePersonalRecords";
import { useSelectedExercise } from "@/contexts/SelectedExerciseContext";
import { useWeightUnit } from "@/contexts/WeightUnitContext";
import { calculatePercentageBreakdown } from "@/lib/percentages";
import { maxWeightForUnit } from "@/lib/units";
import { MAX_WEIGHT_KG } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { PercentageGrid, type FontSize } from "./PercentageGrid";

const FONT_SIZES: FontSize[] = ["sm", "md", "lg"];

export function CalculatorTab() {
  const { allExercises } = useCustomExercises();
  const { exercise, setExercise } = useSelectedExercise();
  const { value, update } = useWorkingWeight(exercise);
  const { getRecord } = usePersonalRecords();
  const { unit, toDisplay, fromDisplay } = useWeightUnit();
  const [fontSize, setFontSize] = useState<FontSize>("md");

  const rows = calculatePercentageBreakdown(value.weight);
  const personalRecord = getRecord(exercise);

  return (
    <div className="space-y-6">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <span className="icon-badge">
              <CalculatorIcon className="h-4 w-4" />
            </span>
            Calculator
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="exercise">Exercise</Label>
            <ExerciseSelect id="exercise" exercises={allExercises} value={exercise} onChange={setExercise} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="weight">Weight ({unit})</Label>
            <Input
              id="weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={maxWeightForUnit(MAX_WEIGHT_KG, unit)}
              value={toDisplay(value.weight)}
              onChange={(e) => update({ ...value, weight: fromDisplay(Number(e.target.value)) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reps">Reps</Label>
            <Input
              id="reps"
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              value={value.reps}
              onChange={(e) => update({ ...value, reps: Number(e.target.value) })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Percent className="h-4 w-4 text-primary" />
          Percentage breakdown
        </h2>
        <div className="flex items-center gap-1 self-start rounded-xl border border-border/60 bg-card/40 p-1 backdrop-blur-xl">
          <ALargeSmall className="ml-1 h-4 w-4 text-muted-foreground" />
          {FONT_SIZES.map((size) => (
            <Button
              key={size}
              size="sm"
              variant={fontSize === size ? "default" : "ghost"}
              className={cn("h-7 px-2", size === "sm" && "text-xs", size === "lg" && "text-base")}
              onClick={() => setFontSize(size)}
            >
              {size.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      <PercentageGrid rows={rows} fontSize={fontSize} personalRecord={personalRecord} />
    </div>
  );
}
