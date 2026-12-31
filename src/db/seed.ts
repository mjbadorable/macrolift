import { eq } from "drizzle-orm";
import * as schema from "./schema";

export const DEFAULT_USER_ID = "marvin";

function dateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seedInitialData(db: any) {
  const existing = await db
    .select()
    .from(schema.userProfile)
    .where(eq(schema.userProfile.id, DEFAULT_USER_ID))
    .limit(1);

  if (existing.length > 0) return;

  // 1. Create Marvin's profile (passcodeHash is null until first-run setup)
  await db.insert(schema.userProfile).values({
    id: DEFAULT_USER_ID,
    name: "Marvin",
    passcodeHash: null,
    unit: "kg",
    theme: "dark",
    goalMode: "cut",
    age: 25,
    sex: "male",
    heightCm: 172,
    weightKg: 74.2,
    activityLevel: "moderate",
    targetCalories: 2200,
    targetProtein: 165,
    targetCarbs: 220,
    targetFat: 65,
    targetWaterMl: 3000,
    restTimerSec: 90,
  });

  // 2. Starter Filipino & fitness My Meals
  await db.insert(schema.savedMeals).values([
    {
      userId: DEFAULT_USER_ID,
      name: "Chicken Adobo (180g) + 1.5c Rice",
      calories: 690,
      protein: 52,
      carbs: 72,
      fat: 20,
    },
    {
      userId: DEFAULT_USER_ID,
      name: "3x Boiled Eggs + 1c Garlic Rice",
      calories: 460,
      protein: 28,
      carbs: 48,
      fat: 16,
    },
    {
      userId: DEFAULT_USER_ID,
      name: "Whey Isolate + 1 Lakatan Banana",
      calories: 245,
      protein: 26,
      carbs: 30,
      fat: 2,
    },
    {
      userId: DEFAULT_USER_ID,
      name: "Chicken Inasal (Paa) + 1.5c Rice",
      calories: 645,
      protein: 46,
      carbs: 68,
      fat: 18,
    },
    {
      userId: DEFAULT_USER_ID,
      name: "Grilled Bangus (150g) + Ensalada",
      calories: 340,
      protein: 32,
      carbs: 12,
      fat: 18,
    },
  ]);

  // 3. Sample food logs for Yesterday & Today (so Copy Yesterday works immediately!)
  const today = dateOffset(0);
  const yesterday = dateOffset(1);
  await db.insert(schema.foodLogs).values([
    {
      userId: DEFAULT_USER_ID,
      date: yesterday,
      slot: "Breakfast",
      name: "3x Boiled Eggs + 1c Garlic Rice",
      calories: 460,
      protein: 28,
      carbs: 48,
      fat: 16,
      source: "favorite",
    },
    {
      userId: DEFAULT_USER_ID,
      date: yesterday,
      slot: "Lunch",
      name: "Chicken Inasal (Paa) + 1.5c Rice",
      calories: 645,
      protein: 46,
      carbs: 68,
      fat: 18,
      source: "ai",
    },
    {
      userId: DEFAULT_USER_ID,
      date: yesterday,
      slot: "Dinner",
      name: "Pork Sinigang Lean + 1c Rice",
      calories: 560,
      protein: 34,
      carbs: 54,
      fat: 22,
      source: "ai",
    },
    {
      userId: DEFAULT_USER_ID,
      date: yesterday,
      slot: "Snacks",
      name: "Whey Isolate + 1 Lakatan Banana",
      calories: 245,
      protein: 26,
      carbs: 30,
      fat: 2,
      source: "favorite",
    },
    // Today
    {
      userId: DEFAULT_USER_ID,
      date: today,
      slot: "Breakfast",
      name: "3x Boiled Eggs + 1c Garlic Rice",
      calories: 460,
      protein: 28,
      carbs: 48,
      fat: 16,
      source: "favorite",
    },
    {
      userId: DEFAULT_USER_ID,
      date: today,
      slot: "Lunch",
      name: "Chicken Adobo (180g) + 1.5c Rice",
      calories: 690,
      protein: 52,
      carbs: 72,
      fat: 20,
      source: "ai",
    },
    {
      userId: DEFAULT_USER_ID,
      date: today,
      slot: "Snacks",
      name: "Whey Isolate + 1 Lakatan Banana",
      calories: 245,
      protein: 26,
      carbs: 30,
      fat: 2,
      source: "favorite",
    },
  ]);

  // 4. Sample 7-day bodyweight & water trend
  const weights = [75.1, 74.9, 74.8, 74.6, 74.5, 74.4, 74.2];
  for (let i = 0; i < weights.length; i++) {
    const daysAgo = weights.length - 1 - i;
    await db.insert(schema.dailyMetrics).values({
      userId: DEFAULT_USER_ID,
      date: dateOffset(daysAgo),
      waterMl: daysAgo === 0 ? 1750 : 2750,
      bodyweightKg: weights[i],
    });
  }

  // 5. Starter Exercise Library with helpful Pinned Machine/Form Notes
  const insertedExercises = await db
    .insert(schema.exercises)
    .values([
      {
        userId: DEFAULT_USER_ID,
        name: "Incline Dumbbell Press",
        muscleGroup: "Chest",
        equipment: "Dumbbell",
        pinnedNote: "Bench notch 3 (30°) · 2s controlled negative",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Flat Barbell Bench Press",
        muscleGroup: "Chest",
        equipment: "Barbell",
        pinnedNote: "Pinky on ring · retract scapula & leg drive",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Cable Lateral Raise",
        muscleGroup: "Shoulders",
        equipment: "Cable",
        pinnedNote: "Pulley at wrist height · lean slightly away",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Overhead Cable Tricep Extension",
        muscleGroup: "Triceps",
        equipment: "Cable",
        pinnedNote: "Rope attachment · full stretch behind head",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Lat Pulldown",
        muscleGroup: "Back",
        equipment: "Cable",
        pinnedNote: "Wide neutral bar · drive elbows to hips",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Chest-Supported T-Bar Row",
        muscleGroup: "Back",
        equipment: "Machine",
        pinnedNote: "Pad notch 4 · pause 1s at peak squeeze",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Face Pulls",
        muscleGroup: "Rear Delts",
        equipment: "Cable",
        pinnedNote: "Eye-level pulley · external rotation at top",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Incline Dumbbell Curl",
        muscleGroup: "Biceps",
        equipment: "Dumbbell",
        pinnedNote: "Bench 45° · keep elbows pinned behind torso",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Barbell Back Squat",
        muscleGroup: "Quads",
        equipment: "Barbell",
        pinnedNote: "Rack pin 11 · brace core, break parallel",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Romanian Deadlift",
        muscleGroup: "Hamstrings",
        equipment: "Barbell",
        pinnedNote: "Soft knees · hinge until mid-shin stretch",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Leg Press",
        muscleGroup: "Quads",
        equipment: "Machine",
        pinnedNote: "Feet low & shoulder-width · no knee lockout",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Seated Calf Raise",
        muscleGroup: "Calves",
        equipment: "Machine",
        pinnedNote: "2s pause at full bottom stretch",
      },
    ])
    .returning();

  const byName = new Map<string, number>();
  for (const ex of insertedExercises) {
    byName.set(ex.name, ex.id);
  }

  // 6. Starter Workout Templates (Push / Pull / Legs)
  const [pushTpl, pullTpl, legsTpl] = await db
    .insert(schema.workoutTemplates)
    .values([
      {
        userId: DEFAULT_USER_ID,
        name: "Push Day A",
        focus: "Chest · Shoulders · Triceps",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Pull Day B",
        focus: "Back · Rear Delts · Biceps",
      },
      {
        userId: DEFAULT_USER_ID,
        name: "Leg Day",
        focus: "Quads · Hamstrings · Calves",
      },
    ])
    .returning();

  await db.insert(schema.templateExercises).values([
    { templateId: pushTpl.id, exerciseId: byName.get("Incline Dumbbell Press")!, orderIndex: 0, defaultSets: 3, defaultReps: 10 },
    { templateId: pushTpl.id, exerciseId: byName.get("Flat Barbell Bench Press")!, orderIndex: 1, defaultSets: 3, defaultReps: 8 },
    { templateId: pushTpl.id, exerciseId: byName.get("Cable Lateral Raise")!, orderIndex: 2, defaultSets: 3, defaultReps: 15 },
    { templateId: pushTpl.id, exerciseId: byName.get("Overhead Cable Tricep Extension")!, orderIndex: 3, defaultSets: 3, defaultReps: 12 },

    { templateId: pullTpl.id, exerciseId: byName.get("Lat Pulldown")!, orderIndex: 0, defaultSets: 3, defaultReps: 10 },
    { templateId: pullTpl.id, exerciseId: byName.get("Chest-Supported T-Bar Row")!, orderIndex: 1, defaultSets: 3, defaultReps: 10 },
    { templateId: pullTpl.id, exerciseId: byName.get("Face Pulls")!, orderIndex: 2, defaultSets: 3, defaultReps: 15 },
    { templateId: pullTpl.id, exerciseId: byName.get("Incline Dumbbell Curl")!, orderIndex: 3, defaultSets: 3, defaultReps: 12 },

    { templateId: legsTpl.id, exerciseId: byName.get("Barbell Back Squat")!, orderIndex: 0, defaultSets: 3, defaultReps: 8 },
    { templateId: legsTpl.id, exerciseId: byName.get("Romanian Deadlift")!, orderIndex: 1, defaultSets: 3, defaultReps: 10 },
    { templateId: legsTpl.id, exerciseId: byName.get("Leg Press")!, orderIndex: 2, defaultSets: 3, defaultReps: 12 },
    { templateId: legsTpl.id, exerciseId: byName.get("Seated Calf Raise")!, orderIndex: 3, defaultSets: 3, defaultReps: 15 },
  ]);

  // 7. Seed two completed past sessions so Previous Session hints & Progress charts work right away
  const threeDaysAgo = new Date(Date.now() - 3 * 86400_000);
  const sixDaysAgo = new Date(Date.now() - 6 * 86400_000);

  const [pastSession1, pastSession2] = await db
    .insert(schema.workoutSessions)
    .values([
      {
        userId: DEFAULT_USER_ID,
        templateId: pushTpl.id,
        name: "Push Day A",
        startedAt: sixDaysAgo,
        completedAt: new Date(sixDaysAgo.getTime() + 48 * 60_000),
        durationSec: 2880,
      },
      {
        userId: DEFAULT_USER_ID,
        templateId: pushTpl.id,
        name: "Push Day A",
        startedAt: threeDaysAgo,
        completedAt: new Date(threeDaysAgo.getTime() + 51 * 60_000),
        durationSec: 3060,
      },
    ])
    .returning();

  const inclineId = byName.get("Incline Dumbbell Press")!;
  const benchId = byName.get("Flat Barbell Bench Press")!;
  const latRaiseId = byName.get("Cable Lateral Raise")!;

  await db.insert(schema.workoutSets).values([
    // 6 days ago
    { sessionId: pastSession1.id, exerciseId: inclineId, setNumber: 1, weightKg: 26, reps: 10, completed: true, isPr: true },
    { sessionId: pastSession1.id, exerciseId: inclineId, setNumber: 2, weightKg: 26, reps: 9, completed: true, isPr: false },
    { sessionId: pastSession1.id, exerciseId: benchId, setNumber: 1, weightKg: 67.5, reps: 8, completed: true, isPr: true },
    // 3 days ago (progressive overload!)
    { sessionId: pastSession2.id, exerciseId: inclineId, setNumber: 1, weightKg: 28, reps: 10, completed: true, isPr: true },
    { sessionId: pastSession2.id, exerciseId: inclineId, setNumber: 2, weightKg: 28, reps: 10, completed: true, isPr: false },
    { sessionId: pastSession2.id, exerciseId: inclineId, setNumber: 3, weightKg: 28, reps: 9, completed: true, isPr: false },
    { sessionId: pastSession2.id, exerciseId: benchId, setNumber: 1, weightKg: 70, reps: 8, completed: true, isPr: true },
    { sessionId: pastSession2.id, exerciseId: benchId, setNumber: 2, weightKg: 70, reps: 8, completed: true, isPr: false },
    { sessionId: pastSession2.id, exerciseId: latRaiseId, setNumber: 1, weightKg: 10, reps: 15, completed: true, isPr: true },
  ]);

  await ensureCustomProgram(db);
}

/**
 * Idempotently ensures Marvin's workout programs exist in the DB:
 * 1. Full Body Every Other Day (Mon / Wed / Fri)
 * 2. Upper / Lower (4-Day) (Mon / Tue / Thu / Fri — adapted from @noda.lifts)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ensureCustomProgram(db: any) {
  const existingTemplates = await db
    .select({ name: schema.workoutTemplates.name })
    .from(schema.workoutTemplates)
    .where(eq(schema.workoutTemplates.userId, DEFAULT_USER_ID));

  const tplNames = new Set(existingTemplates.map((t: { name: string }) => t.name));
  const requiredNames = [
    "Day A — Monday",
    "Day B — Wednesday",
    "Day C — Friday",
    "Upper A — Monday",
    "Lower A — Tuesday",
    "Upper B — Thursday",
    "Lower B — Friday",
  ];
  if (requiredNames.every((name) => tplNames.has(name))) {
    return;
  }

  const existingExercises = await db
    .select()
    .from(schema.exercises)
    .where(eq(schema.exercises.userId, DEFAULT_USER_ID));

  const exByName = new Map<string, number>();
  for (const ex of existingExercises) {
    exByName.set(ex.name, ex.id);
  }

  const programExercises = [
    { name: "Incline Barbell or Dumbbell Press", muscleGroup: "Chest", equipment: "Barbell", pinnedNote: "2 working sets × 6–10 reps · 1–2 RIR | 2–3 min rest" },
    { name: "Wide-Grip Lat Pulldown", muscleGroup: "Back", equipment: "Cable", pinnedNote: "2 working sets × 8–12 reps · 1 RIR | 2 min rest" },
    { name: "Cable Lateral Raise", muscleGroup: "Shoulders", equipment: "Cable", pinnedNote: "3 working sets × 12–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Barbell Squat or Hack Squat", muscleGroup: "Quads", equipment: "Barbell", pinnedNote: "2 working sets × 6–10 reps · 1–2 RIR | 3 min rest" },
    { name: "Lying Hamstring Curl", muscleGroup: "Hamstrings", equipment: "Machine", pinnedNote: "2 working sets × 10–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Standing Barbell or Preacher Curl", muscleGroup: "Biceps", equipment: "Barbell", pinnedNote: "2 working sets × 8–12 reps · 0–1 RIR | 90 sec rest" },
    { name: "Overhead Cable Triceps Extension", muscleGroup: "Triceps", equipment: "Cable", pinnedNote: "2 working sets × 10–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Cable Crunches", muscleGroup: "Core", equipment: "Cable", pinnedNote: "3 working sets × 12–15 reps · 0–1 RIR | 60 sec rest" },

    { name: "Chest-Supported Row", muscleGroup: "Back", equipment: "Machine", pinnedNote: "2 working sets × 8–12 reps · 1 RIR | 2 min rest" },
    { name: "Flat Dumbbell Press or Machine Chest Press", muscleGroup: "Chest", equipment: "Dumbbell", pinnedNote: "2 working sets × 8–12 reps · 1 RIR | 2 min rest" },
    { name: "Machine Lateral Raise", muscleGroup: "Shoulders", equipment: "Machine", pinnedNote: "3 working sets × 12–20 reps · 0–1 RIR | 90 sec rest" },
    { name: "Reverse Pec Deck or Face Pulls", muscleGroup: "Rear Delts", equipment: "Machine", pinnedNote: "2 working sets × 12–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Romanian Deadlift (RDL) or Hip Thrust", muscleGroup: "Hamstrings", equipment: "Barbell", pinnedNote: "2 working sets × 8–10 reps · 1–2 RIR | 2–3 min rest" },
    { name: "Seated Leg Extension", muscleGroup: "Quads", equipment: "Machine", pinnedNote: "2 working sets × 12–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Cable Forearm Routine (Flexors + Extensors)", muscleGroup: "Forearms", equipment: "Cable", pinnedNote: "2 working sets × 12–15 reps each · 0–1 RIR | 60 sec rest" },
    { name: "Hanging Leg Raises", muscleGroup: "Core", equipment: "Bodyweight", pinnedNote: "2 working sets × 12–15 reps · 0–1 RIR | 60 sec rest" },

    { name: "Incline Dumbbell Press", muscleGroup: "Chest", equipment: "Dumbbell", pinnedNote: "2 working sets × 8–12 reps · 1 RIR | 2 min rest" },
    { name: "Single-Arm Cable Lat Pulldown", muscleGroup: "Back", equipment: "Cable", pinnedNote: "2 working sets × 10–12 reps · 1 RIR | 90 sec rest" },
    { name: "45-Degree Leg Press", muscleGroup: "Quads", equipment: "Machine", pinnedNote: "2 working sets × 10–12 reps · 1 RIR | 2 min rest" },
    { name: "Cable Rope Hammer Curl", muscleGroup: "Biceps", equipment: "Cable", pinnedNote: "2 working sets × 12–15 reps · 0–1 RIR | 90 sec rest" },
    { name: "Cable Rope Triceps Pushdown", muscleGroup: "Triceps", equipment: "Cable", pinnedNote: "2 working sets × 10–12 reps · 0–1 RIR | 90 sec rest" },
    { name: "Cable Forearm Routine + Cable Crunches", muscleGroup: "Core", equipment: "Cable", pinnedNote: "2 working sets × 12–15 reps each · 0–1 RIR | 60 sec rest" },

    // Upper / Lower (4-Day) additions
    { name: "Pec Deck Flies", muscleGroup: "Chest", equipment: "Machine", pinnedNote: "2 working sets × 8–12 reps · 0–1 RIR | 90 sec rest · bring inner elbows together" },
    { name: "Incline Dumbbell Curl", muscleGroup: "Biceps", equipment: "Dumbbell", pinnedNote: "2 working sets × 8–12 reps · 0–1 RIR | 90 sec rest · elbows pinned behind torso" },
    { name: "Preacher Curl", muscleGroup: "Biceps", equipment: "Machine", pinnedNote: "2 working sets × 8–12 reps · 0–1 RIR | 90 sec rest · arm pad locks stability" },
    { name: "Reverse Curls", muscleGroup: "Forearms", equipment: "Barbell", pinnedNote: "2 working sets × 10–15 reps · 0–1 RIR | 60 sec rest · overhand grip for brachioradialis" },
    { name: "Sagittal Horizontal Lat Row", muscleGroup: "Back", equipment: "Cable", pinnedNote: "2 working sets × 8–10 reps · 1 RIR | 2 min rest · elbows tucked, pull straight to hip" },
    { name: "Frontal Shoulder Press", muscleGroup: "Shoulders", equipment: "Machine", pinnedNote: "2 working sets × 6–10 reps · 1 RIR | 2 min rest · scapular plane for front & side delts" },
    { name: "Straight-Knee Calf Raises", muscleGroup: "Calves", equipment: "Machine", pinnedNote: "3 working sets × 10–15 reps · 0–1 RIR | 60 sec rest · knees straight, pause at bottom" },
  ];

  const missingExercises = programExercises.filter((ex) => !exByName.has(ex.name));
  if (missingExercises.length > 0) {
    await db
      .insert(schema.exercises)
      .values(
        missingExercises.map((ex) => ({
          userId: DEFAULT_USER_ID,
          ...ex,
          isCustom: false,
        }))
      )
      .onConflictDoNothing();

    const refreshed = await db
      .select()
      .from(schema.exercises)
      .where(eq(schema.exercises.userId, DEFAULT_USER_ID));
    for (const ex of refreshed) {
      exByName.set(ex.name, ex.id);
    }
  }

  const splits: Array<{
    name: string;
    focus: string;
    folder: string;
    items: Array<{ name: string; sets: number; reps: number }>;
  }> = [
    {
      name: "Day A — Monday",
      focus: "Upper Chest, Width & Quads",
      folder: "Full Body Every Other Day",
      items: [
        { name: "Incline Barbell or Dumbbell Press", sets: 2, reps: 8 },
        { name: "Wide-Grip Lat Pulldown", sets: 2, reps: 10 },
        { name: "Cable Lateral Raise", sets: 3, reps: 15 },
        { name: "Barbell Squat or Hack Squat", sets: 2, reps: 8 },
        { name: "Lying Hamstring Curl", sets: 2, reps: 12 },
        { name: "Standing Barbell or Preacher Curl", sets: 2, reps: 10 },
        { name: "Overhead Cable Triceps Extension", sets: 2, reps: 12 },
        { name: "Cable Crunches", sets: 3, reps: 15 },
      ],
    },
    {
      name: "Day B — Wednesday",
      focus: "Back Thickness, Rear Delts & Hinge",
      folder: "Full Body Every Other Day",
      items: [
        { name: "Chest-Supported Row", sets: 2, reps: 10 },
        { name: "Flat Dumbbell Press or Machine Chest Press", sets: 2, reps: 10 },
        { name: "Machine Lateral Raise", sets: 3, reps: 15 },
        { name: "Reverse Pec Deck or Face Pulls", sets: 2, reps: 15 },
        { name: "Romanian Deadlift (RDL) or Hip Thrust", sets: 2, reps: 10 },
        { name: "Seated Leg Extension", sets: 2, reps: 15 },
        { name: "Cable Forearm Routine (Flexors + Extensors)", sets: 2, reps: 15 },
        { name: "Hanging Leg Raises", sets: 2, reps: 15 },
      ],
    },
    {
      name: "Day C — Friday",
      focus: "Aesthetic Triangle & Arm Pump",
      folder: "Full Body Every Other Day",
      items: [
        { name: "Incline Dumbbell Press", sets: 2, reps: 10 },
        { name: "Single-Arm Cable Lat Pulldown", sets: 2, reps: 12 },
        { name: "Cable Lateral Raise", sets: 3, reps: 15 },
        { name: "45-Degree Leg Press", sets: 2, reps: 12 },
        { name: "Lying Hamstring Curl", sets: 2, reps: 12 },
        { name: "Cable Rope Hammer Curl", sets: 2, reps: 15 },
        { name: "Cable Rope Triceps Pushdown", sets: 2, reps: 12 },
        { name: "Cable Forearm Routine + Cable Crunches", sets: 2, reps: 15 },
      ],
    },
    {
      name: "Upper A — Monday",
      focus: "Upper Chest, Lat Width & Arms",
      folder: "Upper / Lower (4-Day)",
      items: [
        { name: "Incline Barbell or Dumbbell Press", sets: 2, reps: 8 },
        { name: "Wide-Grip Lat Pulldown", sets: 2, reps: 8 },
        { name: "Pec Deck Flies", sets: 2, reps: 10 },
        { name: "Chest-Supported Row", sets: 2, reps: 10 },
        { name: "Cable Lateral Raise", sets: 3, reps: 12 },
        { name: "Cable Rope Triceps Pushdown", sets: 2, reps: 10 },
        { name: "Incline Dumbbell Curl", sets: 2, reps: 10 },
        { name: "Reverse Curls", sets: 2, reps: 12 },
      ],
    },
    {
      name: "Lower A — Tuesday",
      focus: "Quad Focus, Hamstrings & Abs",
      folder: "Upper / Lower (4-Day)",
      items: [
        { name: "Barbell Squat or Hack Squat", sets: 2, reps: 8 },
        { name: "Romanian Deadlift (RDL) or Hip Thrust", sets: 2, reps: 8 },
        { name: "Seated Leg Extension", sets: 2, reps: 12 },
        { name: "Lying Hamstring Curl", sets: 2, reps: 12 },
        { name: "Straight-Knee Calf Raises", sets: 3, reps: 12 },
        { name: "Cable Crunches", sets: 3, reps: 12 },
      ],
    },
    {
      name: "Upper B — Thursday",
      focus: "Back Thickness, Shoulders & Arms",
      folder: "Upper / Lower (4-Day)",
      items: [
        { name: "Sagittal Horizontal Lat Row", sets: 2, reps: 10 },
        { name: "Incline Dumbbell Press", sets: 2, reps: 8 },
        { name: "Reverse Pec Deck or Face Pulls", sets: 2, reps: 12 },
        { name: "Frontal Shoulder Press", sets: 2, reps: 8 },
        { name: "Machine Lateral Raise", sets: 3, reps: 12 },
        { name: "Overhead Cable Triceps Extension", sets: 2, reps: 10 },
        { name: "Preacher Curl", sets: 2, reps: 10 },
        { name: "Reverse Curls", sets: 2, reps: 12 },
      ],
    },
    {
      name: "Lower B — Friday",
      focus: "Hinge/Glute Focus, Quads & Abs",
      folder: "Upper / Lower (4-Day)",
      items: [
        { name: "Romanian Deadlift (RDL) or Hip Thrust", sets: 2, reps: 8 },
        { name: "45-Degree Leg Press", sets: 2, reps: 10 },
        { name: "Lying Hamstring Curl", sets: 2, reps: 12 },
        { name: "Seated Leg Extension", sets: 2, reps: 12 },
        { name: "Straight-Knee Calf Raises", sets: 3, reps: 12 },
        { name: "Hanging Leg Raises", sets: 3, reps: 12 },
      ],
    },
  ];

  for (const split of splits) {
    if (tplNames.has(split.name)) continue;
    const insertedTpl = await db
      .insert(schema.workoutTemplates)
      .values({
        userId: DEFAULT_USER_ID,
        name: split.name,
        focus: split.focus,
        folder: split.folder,
        isFavorite: true,
      })
      .onConflictDoNothing()
      .returning();

    const createdTpl = insertedTpl[0];
    if (!createdTpl) continue;

    await db.insert(schema.templateExercises).values(
      split.items
        .filter((item) => exByName.has(item.name))
        .map((item, idx) => ({
          templateId: createdTpl.id,
          exerciseId: exByName.get(item.name)!,
          orderIndex: idx,
          defaultSets: item.sets,
          defaultReps: item.reps,
        }))
    );
  }
}
