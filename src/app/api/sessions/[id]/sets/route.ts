import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutSessions, workoutSets } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { setAddSchema } from "@/lib/validation";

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
  const parsed = setAddSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid set payload" }, { status: 400 });
  }

  const db = await getDb();
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, auth.userId)))
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const existingSets = await db
    .select({ setNumber: workoutSets.setNumber })
    .from(workoutSets)
    .where(
      and(
        eq(workoutSets.sessionId, sessionId),
        eq(workoutSets.exerciseId, parsed.data.exerciseId)
      )
    );

  const nextSetNumber =
    existingSets.reduce((max, s) => Math.max(max, s.setNumber), 0) + 1;

  const [created] = await db
    .insert(workoutSets)
    .values({
      sessionId,
      exerciseId: parsed.data.exerciseId,
      setNumber: nextSetNumber,
      weightKg: parsed.data.weightKg,
      reps: parsed.data.reps,
      completed: false,
      isPr: false,
    })
    .returning();

  return NextResponse.json({ set: created }, { status: 201 });
}
