import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises, templateExercises, workoutTemplates } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { templateCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await getDb();
  const templates = await db
    .select()
    .from(workoutTemplates)
    .where(eq(workoutTemplates.userId, auth.userId))
    .orderBy(desc(workoutTemplates.isFavorite), asc(workoutTemplates.id));

  const allTe = await db
    .select({
      templateId: templateExercises.templateId,
      exerciseId: templateExercises.exerciseId,
      orderIndex: templateExercises.orderIndex,
      defaultSets: templateExercises.defaultSets,
      defaultReps: templateExercises.defaultReps,
      exerciseName: exercises.name,
      muscleGroup: exercises.muscleGroup,
      pinnedNote: exercises.pinnedNote,
    })
    .from(templateExercises)
    .innerJoin(exercises, eq(templateExercises.exerciseId, exercises.id))
    .where(eq(exercises.userId, auth.userId))
    .orderBy(asc(templateExercises.orderIndex));

  const grouped = templates.map((t) => ({
    ...t,
    exercises: allTe.filter((te) => te.templateId === t.id),
  }));

  return NextResponse.json({ templates: grouped });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = templateCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid template" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [tpl] = await db
    .insert(workoutTemplates)
    .values({
      userId: auth.userId,
      name: parsed.data.name,
      focus: parsed.data.focus,
      folder: parsed.data.folder,
    })
    .returning();

  await db.insert(templateExercises).values(
    parsed.data.exercises.map((ex, idx) => ({
      templateId: tpl.id,
      exerciseId: ex.exerciseId,
      orderIndex: idx,
      defaultSets: ex.defaultSets,
      defaultReps: ex.defaultReps,
    }))
  );

  return NextResponse.json({ template: tpl }, { status: 201 });
}
