import { NextResponse } from "next/server";
import { and, eq, isNotNull, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutSessions, workoutSets } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { estimate1RM } from "@/lib/nutrition";
import { setUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ setId: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { setId } = await context.params;
  const numId = Number(setId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid set ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = setUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid set update" }, { status: 400 });
  }

  const db = await getDb();
  const rows = await db
    .select({
      set: workoutSets,
      userId: workoutSessions.userId,
    })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
    .where(and(eq(workoutSets.id, numId), eq(workoutSessions.userId, auth.userId)))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const current = rows[0].set;
  const nextWeight = parsed.data.weightKg ?? current.weightKg;
  const nextReps = parsed.data.reps ?? current.reps;
  const nextSetType = parsed.data.setType ?? current.setType;
  const nextCompleted = parsed.data.completed ?? current.completed;

  // Automatic PR detection for working sets (warmups excluded)
  let isPr = false;
  if (nextCompleted && nextSetType !== "warmup" && nextWeight > 0 && nextReps > 0) {
    const currentScore = estimate1RM(nextWeight, nextReps);
    const pastSets = await db
      .select({
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
      .where(
        and(
          eq(workoutSessions.userId, auth.userId),
          eq(workoutSets.exerciseId, current.exerciseId),
          eq(workoutSets.completed, true),
          isNotNull(workoutSessions.completedAt),
          ne(workoutSets.id, current.id)
        )
      );

    let bestPast = 0;
    for (const ps of pastSets) {
      bestPast = Math.max(bestPast, estimate1RM(ps.weightKg, ps.reps));
    }
    isPr = currentScore > bestPast;
  }

  const [updated] = await db
    .update(workoutSets)
    .set({
      weightKg: nextWeight,
      reps: nextReps,
      setType: nextSetType,
      completed: nextCompleted,
      isPr,
    })
    .where(eq(workoutSets.id, numId))
    .returning();

  return NextResponse.json({ set: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ setId: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { setId } = await context.params;
  const numId = Number(setId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid set ID" }, { status: 400 });
  }

  const db = await getDb();
  const rows = await db
    .select({ id: workoutSets.id })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
    .where(and(eq(workoutSets.id, numId), eq(workoutSessions.userId, auth.userId)))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.delete(workoutSets).where(eq(workoutSets.id, numId));
  return NextResponse.json({ ok: true });
}
