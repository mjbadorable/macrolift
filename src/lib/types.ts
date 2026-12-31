export type MealSlot = "Breakfast" | "Lunch" | "Dinner" | "Snacks";
export type WeightUnit = "kg" | "lbs";
export type ThemeMode = "dark" | "light";
export type GoalMode = "cut" | "maintain" | "bulk";

export type StarterId =
  | "machop"
  | "charmander"
  | "bulbasaur"
  | "squirtle"
  | "pikachu"
  | "riolu";

export interface Profile {
  id: string;
  name: string;
  trainerStarter: StarterId;
  unit: WeightUnit;
  theme: ThemeMode;
  goalMode: GoalMode;
  age: number;
  sex: "male" | "female";
  heightCm: number;
  weightKg: number;
  activityLevel: "sedentary" | "light" | "moderate" | "active";
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  targetWaterMl: number;
  restTimerSec: number;
}

export interface FoodLog {
  id: number;
  date: string;
  slot: MealSlot;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: string;
}

export interface SavedMeal {
  id: number;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DailyMetrics {
  date: string;
  waterMl: number;
  bodyweightKg: number | null;
}

export interface Exercise {
  id: number;
  name: string;
  muscleGroup: string;
  equipment: string;
  pinnedNote: string;
  isCustom: boolean;
}

export interface WorkoutTemplate {
  id: number;
  name: string;
  focus: string;
  folder: string;
  isFavorite: boolean;
  exercises: Array<{
    exerciseId: number;
    exerciseName: string;
    muscleGroup: string;
    pinnedNote: string;
    defaultSets: number;
    defaultReps: number;
  }>;
}

export type SetType = "normal" | "warmup" | "dropset" | "failure";

export interface ActiveSessionSet {
  id: number;
  setNumber: number;
  weightKg: number;
  reps: number;
  setType: SetType;
  completed: boolean;
  isPr: boolean;
  prev: { weightKg: number; reps: number } | null;
}

export interface ActiveSessionExercise {
  exerciseId: number;
  name: string;
  muscleGroup: string;
  pinnedNote: string;
  sets: ActiveSessionSet[];
}

export interface ActiveSession {
  id: number;
  templateId: number | null;
  name: string;
  startedAt: string;
  completedAt: string | null;
  durationSec: number;
  exercises: ActiveSessionExercise[];
}

export interface SessionHistoryItem {
  id: number;
  name: string;
  startedAt: string;
  completedAt: string | null;
  durationSec: number;
}

export interface ProgressData {
  days: number;
  streakDays: number;
  totalWorkouts: number;
  totalMeals?: number;
  totalPrs?: number;
  maxWaterMl?: number;
  bodyweightTrend: Array<{ date: string; weightKg: number }>;
  nutritionTrend: Array<{ date: string; calories: number; protein: number }>;
  workoutDates: string[];
  liftProgression: Record<
    string,
    Array<{ date: string; est1rm: number; weightKg: number; reps: number }>
  >;
}
