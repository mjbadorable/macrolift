import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  dailyMetrics,
  foodLogs,
  savedMeals,
  workoutSessions,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";

const resetSchema = z.object({
  scope: z.enum(["logs_only", "full"]),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reset scope" }, { status: 400 });
  }

  const db = await getDb();

  // Always clear daily food logs, daily metrics, and workout sessions (cascades sets)
  await Promise.all([
    db.delete(foodLogs).where(eq(foodLogs.userId, auth.userId)),
    db.delete(dailyMetrics).where(eq(dailyMetrics.userId, auth.userId)),
    db.delete(workoutSessions).where(eq(workoutSessions.userId, auth.userId)),
  ]);

  if (parsed.data.scope === "full") {
    await db.delete(savedMeals).where(eq(savedMeals.userId, auth.userId));
  }

  return NextResponse.json({ ok: true, scope: parsed.data.scope });
}
