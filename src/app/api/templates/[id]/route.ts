import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises, templateExercises, workoutTemplates } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { templateCreateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = templateCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid template update" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(workoutTemplates)
    .where(and(eq(workoutTemplates.id, numId), eq(workoutTemplates.userId, auth.userId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Verify every submitted exerciseId belongs to this user before modifying template
  const uniqueExIds = Array.from(new Set(parsed.data.exercises.map((e) => e.exerciseId)));
  const ownedExercises = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(eq(exercises.userId, auth.userId), inArray(exercises.id, uniqueExIds)));

  if (ownedExercises.length !== uniqueExIds.length) {
    return NextResponse.json({ error: "Invalid exercise selection" }, { status: 400 });
  }

  const [updated] = await db
    .update(workoutTemplates)
    .set({
      name: parsed.data.name,
      focus: parsed.data.focus,
      folder: parsed.data.folder,
    })
    .where(eq(workoutTemplates.id, numId))
    .returning();

  await db.delete(templateExercises).where(eq(templateExercises.templateId, numId));
  await db.insert(templateExercises).values(
    parsed.data.exercises.map((ex, idx) => ({
      templateId: numId,
      exerciseId: ex.exerciseId,
      orderIndex: idx,
      defaultSets: ex.defaultSets,
      defaultReps: ex.defaultReps,
    }))
  );

  return NextResponse.json({ template: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
  }

  const db = await getDb();
  const deleted = await db
    .delete(workoutTemplates)
    .where(and(eq(workoutTemplates.id, numId), eq(workoutTemplates.userId, auth.userId)))
    .returning({ id: workoutTemplates.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
