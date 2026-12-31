import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutSessions } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { sessionFinishSchema } from "@/lib/validation";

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

  const body = await req.json().catch(() => ({}));
  const parsed = sessionFinishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid finish payload" }, { status: 400 });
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

  const computedSec =
    parsed.data.durationSec ??
    Math.max(
      60,
      Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000)
    );

  const [updated] = await db
    .update(workoutSessions)
    .set({
      completedAt: new Date(),
      durationSec: computedSec,
      notes: parsed.data.notes ?? session.notes,
    })
    .where(eq(workoutSessions.id, sessionId))
    .returning();

  return NextResponse.json({ session: updated });
}

export async function DELETE(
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
  const deleted = await db
    .delete(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, auth.userId)))
    .returning({ id: workoutSessions.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
