import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises, workoutSessions, workoutSets } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
  }

  const db = await getDb();
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, auth.userId)))
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const sets = await db
    .select({
      id: workoutSets.id,
      exerciseId: workoutSets.exerciseId,
      setNumber: workoutSets.setNumber,
      weightKg: workoutSets.weightKg,
      reps: workoutSets.reps,
      setType: workoutSets.setType,
      completed: workoutSets.completed,
      isPr: workoutSets.isPr,
      exerciseName: exercises.name,
      muscleGroup: exercises.muscleGroup,
    })
    .from(workoutSets)
    .innerJoin(exercises, eq(workoutSets.exerciseId, exercises.id))
    .where(eq(workoutSets.sessionId, session.id))
    .orderBy(asc(workoutSets.id));

  const grouped = new Map<
    number,
    {
      exerciseId: number;
      name: string;
      muscleGroup: string;
      sets: Array<{
        id: number;
        setNumber: number;
        weightKg: number;
        reps: number;
        setType: string;
        completed: boolean;
        isPr: boolean;
      }>;
    }
  >();

  let totalVolumeKg = 0;
  let completedSets = 0;
  let prCount = 0;

  for (const s of sets) {
    if (s.completed) {
      completedSets++;
      if (s.setType !== "warmup") totalVolumeKg += s.weightKg * s.reps;
      if (s.isPr) prCount++;
    }
    if (!grouped.has(s.exerciseId)) {
      grouped.set(s.exerciseId, {
        exerciseId: s.exerciseId,
        name: s.exerciseName,
        muscleGroup: s.muscleGroup,
        sets: [],
      });
    }
    grouped.get(s.exerciseId)!.sets.push({
      id: s.id,
      setNumber: s.setNumber,
      weightKg: s.weightKg,
      reps: s.reps,
      setType: s.setType,
      completed: s.completed,
      isPr: s.isPr,
    });
  }

  return NextResponse.json({
    session: {
      ...session,
      totalVolumeKg: Math.round(totalVolumeKg),
      completedSets,
      prCount,
      exercises: Array.from(grouped.values()),
    },
  });
}
