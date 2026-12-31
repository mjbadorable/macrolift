import { NextResponse } from "next/server";
import { and, asc, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  exercises,
  templateExercises,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { sessionStartSchema } from "@/lib/validation";

async function buildSessionDetail(userId: string, sessionId: number) {
  const db = await getDb();
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)))
    .limit(1);

  if (!session) return null;

  const sets = await db
    .select({
      id: workoutSets.id,
      sessionId: workoutSets.sessionId,
      exerciseId: workoutSets.exerciseId,
      setNumber: workoutSets.setNumber,
      weightKg: workoutSets.weightKg,
      reps: workoutSets.reps,
      setType: workoutSets.setType,
      completed: workoutSets.completed,
      isPr: workoutSets.isPr,
      exerciseName: exercises.name,
      muscleGroup: exercises.muscleGroup,
      pinnedNote: exercises.pinnedNote,
    })
    .from(workoutSets)
    .innerJoin(exercises, eq(workoutSets.exerciseId, exercises.id))
    .where(eq(workoutSets.sessionId, session.id))
    .orderBy(asc(workoutSets.id));

  // Fetch previous completed sets for each exercise in this session
  const completedHistory = await db
    .select({
      exerciseId: workoutSets.exerciseId,
      setNumber: workoutSets.setNumber,
      weightKg: workoutSets.weightKg,
      reps: workoutSets.reps,
      sessionId: workoutSets.sessionId,
      completedAt: workoutSessions.completedAt,
    })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
    .where(
      and(
        eq(workoutSessions.userId, userId),
        isNotNull(workoutSessions.completedAt),
        eq(workoutSets.completed, true)
      )
    )
    .orderBy(desc(workoutSessions.completedAt), asc(workoutSets.setNumber));

  // Map exerciseId -> latest session's sets by setNumber
  const prevByEx = new Map<number, Map<number, { weightKg: number; reps: number }>>();
  const latestSessionForEx = new Map<number, number>();

  for (const row of completedHistory) {
    if (row.sessionId === session.id) continue;
    const chosenSession = latestSessionForEx.get(row.exerciseId);
    if (chosenSession === undefined) {
      latestSessionForEx.set(row.exerciseId, row.sessionId);
    } else if (chosenSession !== row.sessionId) {
      continue;
    }
    if (!prevByEx.has(row.exerciseId)) prevByEx.set(row.exerciseId, new Map());
    prevByEx.get(row.exerciseId)!.set(row.setNumber, {
      weightKg: row.weightKg,
      reps: row.reps,
    });
  }

  // Group sets by exercise preserving insertion order
  const exMap = new Map<
    number,
    {
      exerciseId: number;
      name: string;
      muscleGroup: string;
      pinnedNote: string;
      sets: Array<{
        id: number;
        setNumber: number;
        weightKg: number;
        reps: number;
        setType: string;
        completed: boolean;
        isPr: boolean;
        prev: { weightKg: number; reps: number } | null;
      }>;
    }
  >();

  for (const s of sets) {
    if (!exMap.has(s.exerciseId)) {
      exMap.set(s.exerciseId, {
        exerciseId: s.exerciseId,
        name: s.exerciseName,
        muscleGroup: s.muscleGroup,
        pinnedNote: s.pinnedNote,
        sets: [],
      });
    }
    exMap.get(s.exerciseId)!.sets.push({
      id: s.id,
      setNumber: s.setNumber,
      weightKg: s.weightKg,
      reps: s.reps,
      setType: s.setType,
      completed: s.completed,
      isPr: s.isPr,
      prev: prevByEx.get(s.exerciseId)?.get(s.setNumber) ?? null,
    });
  }

  return {
    ...session,
    exercises: Array.from(exMap.values()),
  };
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await getDb();
  const activeRows = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, auth.userId), isNull(workoutSessions.completedAt)))
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1);

  const activeSession = activeRows[0]
    ? await buildSessionDetail(auth.userId, activeRows[0].id)
    : null;

  const history = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, auth.userId), isNotNull(workoutSessions.completedAt)))
    .orderBy(desc(workoutSessions.completedAt))
    .limit(20);

  return NextResponse.json({ activeSession, history });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => ({}));
  const parsed = sessionStartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session start payload" }, { status: 400 });
  }

  const db = await getDb();

  // If an active session already exists, return it instead of duplicating
  const existingActive = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, auth.userId), isNull(workoutSessions.completedAt)))
    .limit(1);

  if (existingActive.length > 0) {
    const detail = await buildSessionDetail(auth.userId, existingActive[0].id);
    return NextResponse.json({ session: detail });
  }

  let sessionName = parsed.data.name || "Quick Workout";
  let tplExercises: Array<{ exerciseId: number; defaultSets: number; defaultReps: number }> = [];

  if (parsed.data.templateId) {
    const [tpl] = await db
      .select()
      .from(workoutTemplates)
      .where(
        and(
          eq(workoutTemplates.id, parsed.data.templateId),
          eq(workoutTemplates.userId, auth.userId)
        )
      )
      .limit(1);

    if (!tpl) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }
    sessionName = tpl.name;
    tplExercises = await db
      .select({
        exerciseId: templateExercises.exerciseId,
        defaultSets: templateExercises.defaultSets,
        defaultReps: templateExercises.defaultReps,
      })
      .from(templateExercises)
      .where(eq(templateExercises.templateId, tpl.id))
      .orderBy(asc(templateExercises.orderIndex));
  }

  const [created] = await db
    .insert(workoutSessions)
    .values({
      userId: auth.userId,
      templateId: parsed.data.templateId ?? null,
      name: sessionName,
    })
    .returning();

  // Pre-fill sets using last completed session's weights where available
  for (const te of tplExercises) {
    const lastSets = await db
      .select({
        setNumber: workoutSets.setNumber,
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
      .where(
        and(
          eq(workoutSessions.userId, auth.userId),
          eq(workoutSets.exerciseId, te.exerciseId),
          isNotNull(workoutSessions.completedAt),
          eq(workoutSets.completed, true)
        )
      )
      .orderBy(desc(workoutSessions.completedAt), asc(workoutSets.setNumber))
      .limit(te.defaultSets);

    const rowsToInsert = Array.from({ length: te.defaultSets }, (_, i) => {
      const prev = lastSets[i] ?? lastSets[0];
      return {
        sessionId: created.id,
        exerciseId: te.exerciseId,
        setNumber: i + 1,
        weightKg: prev?.weightKg ?? 0,
        reps: prev?.reps ?? te.defaultReps,
        completed: false,
        isPr: false,
      };
    });
    await db.insert(workoutSets).values(rowsToInsert);
  }

  const detail = await buildSessionDetail(auth.userId, created.id);
  return NextResponse.json({ session: detail }, { status: 201 });
}
