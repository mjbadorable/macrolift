import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { userProfile } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { calculateTargets, type ActivityLevel, type GoalMode, type Sex } from "@/lib/nutrition";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await getDb();
  const rows = await db
    .select({
      id: userProfile.id,
      name: userProfile.name,
      trainerStarter: userProfile.trainerStarter,
      unit: userProfile.unit,
      theme: userProfile.theme,
      goalMode: userProfile.goalMode,
      age: userProfile.age,
      sex: userProfile.sex,
      heightCm: userProfile.heightCm,
      weightKg: userProfile.weightKg,
      activityLevel: userProfile.activityLevel,
      targetCalories: userProfile.targetCalories,
      targetProtein: userProfile.targetProtein,
      targetCarbs: userProfile.targetCarbs,
      targetFat: userProfile.targetFat,
      targetWaterMl: userProfile.targetWaterMl,
      restTimerSec: userProfile.restTimerSec,
    })
    .from(userProfile)
    .where(eq(userProfile.id, auth.userId))
    .limit(1);

  return NextResponse.json({ profile: rows[0] ?? null });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile update" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [current] = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.id, auth.userId))
    .limit(1);

  if (!current) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const d = parsed.data;
  const nextAge = d.age ?? current.age;
  const nextSex = (d.sex ?? current.sex) as Sex;
  const nextHeightCm = d.heightCm ?? current.heightCm;
  const nextWeightKg = d.weightKg ?? current.weightKg;
  const nextActivity = (d.activityLevel ?? current.activityLevel) as ActivityLevel;
  const nextGoal = (d.goalMode ?? current.goalMode) as GoalMode;

  let targetCalories = d.targetCalories ?? current.targetCalories;
  let targetProtein = d.targetProtein ?? current.targetProtein;
  let targetCarbs = d.targetCarbs ?? current.targetCarbs;
  let targetFat = d.targetFat ?? current.targetFat;

  if (d.recalculateFromTdee) {
    const calc = calculateTargets({
      age: nextAge,
      sex: nextSex,
      heightCm: nextHeightCm,
      weightKg: nextWeightKg,
      activityLevel: nextActivity,
      goalMode: nextGoal,
    });
    targetCalories = calc.calories;
    targetProtein = calc.protein;
    targetCarbs = calc.carbs;
    targetFat = calc.fat;
  }

  const [updated] = await db
    .update(userProfile)
    .set({
      name: d.name ?? current.name,
      trainerStarter: d.trainerStarter ?? current.trainerStarter,
      unit: d.unit ?? current.unit,
      theme: d.theme ?? current.theme,
      goalMode: nextGoal,
      age: nextAge,
      sex: nextSex,
      heightCm: nextHeightCm,
      weightKg: nextWeightKg,
      activityLevel: nextActivity,
      targetCalories,
      targetProtein,
      targetCarbs,
      targetFat,
      targetWaterMl: d.targetWaterMl ?? current.targetWaterMl,
      restTimerSec: d.restTimerSec ?? current.restTimerSec,
      updatedAt: new Date(),
    })
    .where(eq(userProfile.id, auth.userId))
    .returning({
      id: userProfile.id,
      name: userProfile.name,
      trainerStarter: userProfile.trainerStarter,
      unit: userProfile.unit,
      theme: userProfile.theme,
      goalMode: userProfile.goalMode,
      age: userProfile.age,
      sex: userProfile.sex,
      heightCm: userProfile.heightCm,
      weightKg: userProfile.weightKg,
      activityLevel: userProfile.activityLevel,
      targetCalories: userProfile.targetCalories,
      targetProtein: userProfile.targetProtein,
      targetCarbs: userProfile.targetCarbs,
      targetFat: userProfile.targetFat,
      targetWaterMl: userProfile.targetWaterMl,
      restTimerSec: userProfile.restTimerSec,
    });

  return NextResponse.json({ profile: updated });
}
