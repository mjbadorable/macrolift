import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyMetrics,
  exercises,
  foodLogs,
  savedMeals,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";

function csvEscape(v: unknown): string {
  const s = String(v ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";

  const db = await getDb();
  const [foods, meals, metrics, exList, templates, sessions] = await Promise.all([
    db.select().from(foodLogs).where(eq(foodLogs.userId, auth.userId)),
    db.select().from(savedMeals).where(eq(savedMeals.userId, auth.userId)),
    db.select().from(dailyMetrics).where(eq(dailyMetrics.userId, auth.userId)),
    db.select().from(exercises).where(eq(exercises.userId, auth.userId)),
    db.select().from(workoutTemplates).where(eq(workoutTemplates.userId, auth.userId)),
    db.select().from(workoutSessions).where(eq(workoutSessions.userId, auth.userId)),
  ]);

  const sessionIds = new Set(sessions.map((s) => s.id));
  const allSets = (await db.select().from(workoutSets)).filter((s) =>
    sessionIds.has(s.sessionId)
  );

  if (format === "csv") {
    const header = "type,date,slot_or_workout,name,calories_or_weight,protein_or_reps,carbs,fat";
    const rows: string[] = [header];
    for (const f of foods) {
      rows.push(
        ["food", f.date, f.slot, f.name, f.calories, f.protein, f.carbs, f.fat]
          .map(csvEscape)
          .join(",")
      );
    }
    const exById = new Map(exList.map((e) => [e.id, e.name]));
    const sessById = new Map(sessions.map((s) => [s.id, s]));
    for (const st of allSets) {
      const sess = sessById.get(st.sessionId);
      const dt = sess?.completedAt
        ? new Date(sess.completedAt).toISOString().slice(0, 10)
        : "";
      rows.push(
        [
          "workout_set",
          dt,
          sess?.name ?? "",
          exById.get(st.exerciseId) ?? "",
          st.weightKg,
          st.reps,
          st.completed ? "done" : "open",
          st.isPr ? "PR" : "",
        ]
          .map(csvEscape)
          .join(",")
      );
    }

    return new NextResponse(rows.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="macrolift-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    app: "MacroLift",
    foodLogs: foods,
    savedMeals: meals,
    dailyMetrics: metrics,
    exercises: exList,
    workoutTemplates: templates,
    workoutSessions: sessions,
    workoutSets: allSets,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="macrolift-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
