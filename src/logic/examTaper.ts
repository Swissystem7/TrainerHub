export interface ExerciseEntry {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
  durationMinutes: number;
}

export interface ExamTaperOptions {
  setReductionPercent?: number;
  maxDurationMinutes?: number;
  maintainIntensity?: boolean;
}

export const DEFAULT_EXAM_TAPER: Required<ExamTaperOptions> = {
  setReductionPercent: 30,
  maxDurationMinutes: 25,
  maintainIntensity: true,
};

export function applyExamTaper(
  entry: ExerciseEntry,
  options: ExamTaperOptions = {}
): ExerciseEntry {
  const config = { ...DEFAULT_EXAM_TAPER, ...options };
  const reducedSets = Math.max(1, Math.floor(entry.sets * (1 - config.setReductionPercent / 100)));
  const duration = Math.min(entry.durationMinutes, config.maxDurationMinutes);
  return {
    ...entry,
    sets: reducedSets,
    durationMinutes: duration,
  };
}

export function applyExamTaperToWorkout(
  workout: ExerciseEntry[],
  options: ExamTaperOptions = {}
): ExerciseEntry[] {
  return workout.map((entry) => applyExamTaper(entry, options));
}

export function cnsFatigueAlert(entry: ExerciseEntry): string | null {
  if (entry.sets >= 6 || entry.durationMinutes >= 20) {
    return "CNS fatigue alert: high volume detected, consider extra rest";
  }
  return null;
}

export function strengthMaintenanceTarget(weightKg: number): number {
  return Math.round(weightKg * 0.9);
}

export function isExamModeEnabled(mode: string | null): boolean {
  return mode === "exam";
}
