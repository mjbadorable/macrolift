import { NextResponse } from "next/server";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyMetrics,
  exercises,
  foodLogs,
  workoutSessions,
  workoutSets,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { estimate1RM } from "@/lib/nutrition";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const daysParam = Number(searchParams.get("days") ?? 30);
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;

  const db = await getDb();

  const [metrics, foods, sessions, allSets] = await Promise.all([
    db
      .select()
      .from(dailyMetrics)
      .where(eq(dailyMetrics.userId, auth.userId))
      .orderBy(asc(dailyMetrics.date)),
    db
      .select()
      .from(foodLogs)
      .where(eq(foodLogs.userId, auth.userId))
      .orderBy(asc(foodLogs.date)),
    db
      .select()
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, auth.userId), isNotNull(workoutSessions.completedAt)))
      .orderBy(asc(workoutSessions.completedAt)),
    db
      .select({
        exerciseId: workoutSets.exerciseId,
        exerciseName: exercises.name,
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
        isPr: workoutSets.isPr,
        completedAt: workoutSessions.completedAt,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
      .innerJoin(exercises, eq(workoutSets.exerciseId, exercises.id))
      .where(
        and(
          eq(workoutSessions.userId, auth.userId),
          eq(workoutSets.completed, true),
          isNotNull(workoutSessions.completedAt)
        )
      )
      .orderBy(asc(workoutSessions.completedAt)),
  ]);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  // Bodyweight trend
  const bodyweightTrend = metrics
    .filter((m) => m.bodyweightKg !== null && m.date >= cutoffIso)
    .map((m) => ({ date: m.date, weightKg: m.bodyweightKg as number }));

  // Daily calories & protein
  const dailyMap = new Map<string, { date: string; calories: number; protein: number }>();
  for (const f of foods) {
    if (f.date < cutoffIso) continue;
    const entry = dailyMap.get(f.date) ?? { date: f.date, calories: 0, protein: 0 };
    entry.calories += f.calories;
    entry.protein += f.protein;
    dailyMap.set(f.date, entry);
  }
  const nutritionTrend = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Logging streak (consecutive days with food logs or completed workouts)
  const activeDates = new Set<string>();
  for (const f of foods) activeDates.add(f.date);
  for (const s of sessions) {
    if (s.completedAt) activeDates.add(new Date(s.completedAt).toISOString().slice(0, 10));
  }
  let streakDays = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    if (activeDates.has(iso)) {
      streakDays++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Allow today not logged yet if yesterday was logged
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Workout calendar dates
  const workoutDates = sessions
    .filter((s) => s.completedAt)
    .map((s) => new Date(s.completedAt!).toISOString().slice(0, 10));

  // Per-exercise estimated 1RM progression
  const liftMap = new Map<
    string,
    Array<{ date: string; est1rm: number; weightKg: number; reps: number }>
  >();

  for (const s of allSets) {
    if (!s.completedAt) continue;
    const date = new Date(s.completedAt).toISOString().slice(0, 10);
    const est1rm = estimate1RM(s.weightKg, s.reps);
    const arr = liftMap.get(s.exerciseName) ?? [];
    const sameDay = arr.find((p) => p.date === date);
    if (sameDay) {
      if (est1rm > sameDay.est1rm) {
        sameDay.est1rm = est1rm;
        sameDay.weightKg = s.weightKg;
        sameDay.reps = s.reps;
      }
    } else {
      arr.push({ date, est1rm, weightKg: s.weightKg, reps: s.reps });
    }
    liftMap.set(s.exerciseName, arr);
  }

  const liftProgression = Object.fromEntries(liftMap.entries());
  const totalPrs = allSets.filter((s) => s.isPr).length;
  const maxWaterMl = metrics.reduce((m, row) => Math.max(m, row.waterMl), 0);

  return NextResponse.json({
    days,
    streakDays,
    totalWorkouts: sessions.length,
    totalMeals: foods.length,
    totalPrs,
    maxWaterMl,
    bodyweightTrend,
    nutritionTrend,
    workoutDates,
    liftProgression,
  });
}
