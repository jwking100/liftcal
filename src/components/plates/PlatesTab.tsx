import { useEffect, useRef, useState } from "react";
import { Disc3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExerciseSelect } from "@/components/ExerciseSelect";
import { useCustomExercises } from "@/hooks/useCustomExercises";
import { useWorkingWeight } from "@/hooks/useWorkingWeight";
import { useHapticFeedback } from "@/hooks/useHapticFeedback";
import { useSelectedExercise } from "@/contexts/SelectedExerciseContext";
import { useWeightUnit } from "@/contexts/WeightUnitContext";
import { calculatePlates } from "@/lib/plates";
import { maxWeightForUnit } from "@/lib/units";
import {
  BAR_WEIGHT_OPTIONS_BY_UNIT,
  DEFAULT_BAR_WEIGHT_BY_UNIT,
  MAX_WEIGHT_KG,
  PLATE_COLORS_BY_UNIT,
  PLATE_WEIGHTS_BY_UNIT,
} from "@/lib/constants";
import { BarbellVisual } from "./BarbellVisual";

export function PlatesTab() {
  const { allExercises } = useCustomExercises();
  const { exercise, setExercise } = useSelectedExercise();
  const { value, update } = useWorkingWeight(exercise);
  const { unit, toDisplay, fromDisplay } = useWeightUnit();
  const [barWeight, setBarWeight] = useState(DEFAULT_BAR_WEIGHT_BY_UNIT[unit]);
  const vibrate = useHapticFeedback();
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setBarWeight(DEFAULT_BAR_WEIGHT_BY_UNIT[unit]);
  }, [unit]);

  const displayWeight = toDisplay(value.weight);
  const breakdown = calculatePlates(displayWeight, barWeight, PLATE_WEIGHTS_BY_UNIT[unit]);
  const breakdownKey = breakdown.perSide.join(",");

  useEffect(() => {
    if (lastKeyRef.current !== null && breakdownKey !== lastKeyRef.current) {
      vibrate(12);
    }
    lastKeyRef.current = breakdownKey;
  }, [breakdownKey, vibrate]);

  return (
    <div className="space-y-6">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <span className="icon-badge">
              <Disc3 className="h-4 w-4" />
            </span>
            Plates
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="plates-exercise">Exercise</Label>
            <ExerciseSelect
              id="plates-exercise"
              exercises={allExercises}
              value={exercise}
              onChange={setExercise}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plates-weight">Total weight ({unit})</Label>
            <Input
              id="plates-weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={maxWeightForUnit(MAX_WEIGHT_KG, unit)}
              value={displayWeight}
              onChange={(e) => update({ ...value, weight: fromDisplay(Number(e.target.value)) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bar-weight">Bar weight ({unit})</Label>
            <Select value={String(barWeight)} onValueChange={(v) => setBarWeight(Number(v))}>
              <SelectTrigger id="bar-weight">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BAR_WEIGHT_OPTIONS_BY_UNIT[unit].map((weight) => (
                  <SelectItem key={weight} value={String(weight)}>
                    {weight} {unit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="hero-surface space-y-5 p-6">
        <BarbellVisual perSide={breakdown.perSide} />

        <div className="flex flex-wrap items-center justify-center gap-2">
          {breakdown.perSide.length === 0 ? (
            <span className="text-sm text-muted-foreground">No plates needed — bar only</span>
          ) : (
            breakdown.perSide.map((plate, index) => (
              <span
                key={index}
                className="flex items-center gap-1.5 rounded-full border border-border/60 bg-secondary/60 py-1 pl-1.5 pr-3 text-sm font-medium tabular-nums"
              >
                <span
                  className="h-3 w-3 rounded-full ring-1 ring-black/20"
                  style={{ backgroundColor: PLATE_COLORS_BY_UNIT[unit][plate] ?? "#9ca3af" }}
                />
                {plate} {unit}
              </span>
            ))
          )}
        </div>

        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total loaded</p>
          <p className="gradient-text text-3xl font-extrabold tabular-nums">
            {breakdown.loadedWeight} {unit}
          </p>
          {breakdown.remainder > 0 && (
            <p className="mt-1 text-xs text-warning">
              {breakdown.remainder} {unit} short of target per side
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
