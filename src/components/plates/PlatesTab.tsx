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
import { calculatePlates } from "@/lib/plates";
import { BARBELL_WEIGHT_KG, PLATE_COLORS } from "@/lib/constants";
import { BarbellVisual } from "./BarbellVisual";

const BAR_WEIGHT_OPTIONS_KG = [15, 20] as const;

export function PlatesTab() {
  const { allExercises } = useCustomExercises();
  const { exercise, setExercise } = useSelectedExercise();
  const { value, update } = useWorkingWeight(exercise);
  const [barWeight, setBarWeight] = useState(BARBELL_WEIGHT_KG);
  const vibrate = useHapticFeedback();
  const lastKeyRef = useRef<string | null>(null);

  const breakdown = calculatePlates(value.weight, barWeight);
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
            <Label htmlFor="plates-weight">Total weight (kg)</Label>
            <Input
              id="plates-weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={10000}
              value={value.weight}
              onChange={(e) => update({ ...value, weight: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bar-weight">Bar weight (kg)</Label>
            <Select value={String(barWeight)} onValueChange={(v) => setBarWeight(Number(v))}>
              <SelectTrigger id="bar-weight">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BAR_WEIGHT_OPTIONS_KG.map((weight) => (
                  <SelectItem key={weight} value={String(weight)}>
                    {weight} kg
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
                  style={{ backgroundColor: PLATE_COLORS[plate] ?? "#9ca3af" }}
                />
                {plate} kg
              </span>
            ))
          )}
        </div>

        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total loaded</p>
          <p className="gradient-text text-3xl font-extrabold tabular-nums">{breakdown.loadedWeight} kg</p>
          {breakdown.remainder > 0 && (
            <p className="mt-1 text-xs text-warning">
              {breakdown.remainder} kg short of target per side
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
