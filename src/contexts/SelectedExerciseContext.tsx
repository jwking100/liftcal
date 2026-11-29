import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useCustomExercises } from "@/hooks/useCustomExercises";

interface SelectedExerciseContextValue {
  exercise: string;
  setExercise: (exercise: string) => void;
}

const SelectedExerciseContext = createContext<SelectedExerciseContextValue | undefined>(undefined);

/**
 * Shares the "currently selected exercise" between Calculator and Plates so
 * switching tabs (which unmounts the inactive one) doesn't reset it back to
 * the first exercise in the list.
 */
export function SelectedExerciseProvider({ children }: { children: ReactNode }) {
  const { allExercises } = useCustomExercises();
  const [exercise, setExercise] = useState(allExercises[0] ?? "");

  useEffect(() => {
    if (!exercise && allExercises.length > 0) setExercise(allExercises[0]);
  }, [allExercises, exercise]);

  return (
    <SelectedExerciseContext.Provider value={{ exercise, setExercise }}>
      {children}
    </SelectedExerciseContext.Provider>
  );
}

export function useSelectedExercise() {
  const context = useContext(SelectedExerciseContext);
  if (!context) {
    throw new Error("useSelectedExercise must be used within a SelectedExerciseProvider");
  }
  return context;
}
