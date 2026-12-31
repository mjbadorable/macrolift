import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises, workoutSessions, workoutSets } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { sessionSwapSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = sessionSwapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid swap payload" }, { status: 400 });
  }

  const { fromExerciseId, toExerciseId } = parsed.data;
  const db = await getDb();

  const [[session], [targetEx]] = await Promise.all([
    db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, auth.userId)))
      .limit(1),
    db
      .select({ id: exercises.id, name: exercises.name })
      .from(exercises)
      .where(and(eq(exercises.id, toExerciseId), eq(exercises.userId, auth.userId)))
      .limit(1),
  ]);

  if (!session || !targetEx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db
    .update(workoutSets)
    .set({ exerciseId: toExerciseId, isPr: false })
    .where(
      and(
        eq(workoutSets.sessionId, sessionId),
        eq(workoutSets.exerciseId, fromExerciseId)
      )
    );

  return NextResponse.json({ ok: true, swappedTo: targetEx.name });
}
