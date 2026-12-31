import { z } from "zod";

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")
  .refine((val) => {
    const parsed = new Date(`${val}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val;
  }, "Invalid calendar date");

export const mealSlotSchema = z.enum(["Breakfast", "Lunch", "Dinner", "Snacks"]);

export const passcodeSchema = z.object({
  passcode: z
    .string()
    .min(4, "Passcode must be at least 4 characters")
    .max(64, "Passcode too long"),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  trainerStarter: z
    .enum(["machop", "charmander", "bulbasaur", "squirtle", "pikachu", "riolu"])
    .optional(),
  unit: z.enum(["kg", "lbs"]).optional(),
  theme: z.enum(["dark", "light"]).optional(),
  goalMode: z.enum(["cut", "maintain", "bulk"]).optional(),
  age: z.number().int().min(13).max(100).optional(),
  sex: z.enum(["male", "female"]).optional(),
  heightCm: z.number().int().min(100).max(250).optional(),
  weightKg: z.number().min(30).max(300).optional(),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active"]).optional(),
  targetCalories: z.number().int().min(1000).max(8000).optional(),
  targetProtein: z.number().int().min(30).max(500).optional(),
  targetCarbs: z.number().int().min(20).max(1000).optional(),
  targetFat: z.number().int().min(15).max(300).optional(),
  targetWaterMl: z.number().int().min(500).max(10000).optional(),
  restTimerSec: z.number().int().min(15).max(600).optional(),
  recalculateFromTdee: z.boolean().optional(),
});

export const foodLogCreateSchema = z.object({
  date: dateSchema,
  slot: mealSlotSchema,
  name: z.string().trim().min(1).max(120),
  calories: z.number().int().min(0).max(10000),
  protein: z.number().int().min(0).max(500),
  carbs: z.number().int().min(0).max(1000),
  fat: z.number().int().min(0).max(500),
  source: z.enum(["ai", "favorite", "manual", "copy"]).default("manual"),
  saveToFavorites: z.boolean().optional(),
});

export const foodLogUpdateSchema = z.object({
  slot: mealSlotSchema.optional(),
  name: z.string().trim().min(1).max(120).optional(),
  calories: z.number().int().min(0).max(10000).optional(),
  protein: z.number().int().min(0).max(500).optional(),
  carbs: z.number().int().min(0).max(1000).optional(),
  fat: z.number().int().min(0).max(500).optional(),
});

export const savedMealUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  calories: z.number().int().min(0).max(10000),
  protein: z.number().int().min(0).max(500),
  carbs: z.number().int().min(0).max(1000),
  fat: z.number().int().min(0).max(500),
});

export const copyYesterdaySchema = z.object({
  date: dateSchema,
  slot: mealSlotSchema,
});

export const aiEstimateSchema = z.object({
  mode: z.enum(["meal", "scale"]).default("meal"),
  prompt: z.string().trim().max(500).optional(),
  imageBase64: z.string().max(4_500_000).optional(), // ~3MB image cap
  imageMimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).optional(),
});

export const dailyMetricUpdateSchema = z.object({
  date: dateSchema,
  waterDeltaMl: z.number().int().min(-2000).max(2000).optional(),
  waterMl: z.number().int().min(0).max(15000).optional(),
  bodyweightKg: z.number().min(30).max(300).optional(),
});

export const exerciseCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  muscleGroup: z.string().trim().min(1).max(40),
  equipment: z.string().trim().min(1).max(40).default("Dumbbell"),
  pinnedNote: z.string().trim().max(240).default(""),
});

export const exerciseNoteUpdateSchema = z.object({
  pinnedNote: z.string().trim().max(240),
});

export const templateCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  focus: z.string().trim().max(120).default(""),
  folder: z.string().trim().max(80).default(""),
  exercises: z
    .array(
      z.object({
        exerciseId: z.number().int().positive(),
        defaultSets: z.number().int().min(1).max(12).default(3),
        defaultReps: z.number().int().min(1).max(50).default(10),
      })
    )
    .min(1)
    .max(20),
});

export const sessionStartSchema = z.object({
  templateId: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(80).optional(),
});

export const setUpdateSchema = z.object({
  weightKg: z.number().min(0).max(1000).optional(),
  reps: z.number().int().min(0).max(200).optional(),
  setType: z.enum(["normal", "warmup", "dropset", "failure"]).optional(),
  completed: z.boolean().optional(),
});

export const sessionSwapSchema = z.object({
  fromExerciseId: z.number().int().positive(),
  toExerciseId: z.number().int().positive(),
});

export const savedMealCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  calories: z.number().int().min(0).max(10000),
  protein: z.number().int().min(0).max(500),
  carbs: z.number().int().min(0).max(1000),
  fat: z.number().int().min(0).max(500),
});

export const setAddSchema = z.object({
  exerciseId: z.number().int().positive(),
  weightKg: z.number().min(0).max(1000).default(0),
  reps: z.number().int().min(0).max(200).default(10),
  count: z.number().int().min(1).max(10).default(1),
});

export const sessionFinishSchema = z.object({
  durationSec: z.number().int().min(0).max(86400).optional(),
  notes: z.string().trim().max(500).optional(),
});

/**
 * Formula-injection-safe CSV cell escaper (CWE-1236).
 */
export function csvEscape(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
