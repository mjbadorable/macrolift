import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyMetrics, foodLogs, savedMeals } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { dateSchema, foodLogCreateSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const rawDate = searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const parsedDate = dateSchema.safeParse(rawDate);
  if (!parsedDate.success) {
    return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
  }

  const db = await getDb();
  const [logs, favorites, metricsRows] = await Promise.all([
    db
      .select()
      .from(foodLogs)
      .where(and(eq(foodLogs.userId, auth.userId), eq(foodLogs.date, parsedDate.data)))
      .orderBy(desc(foodLogs.createdAt)),
    db
      .select()
      .from(savedMeals)
      .where(eq(savedMeals.userId, auth.userId))
      .orderBy(desc(savedMeals.createdAt))
      .limit(30),
    db
      .select()
      .from(dailyMetrics)
      .where(and(eq(dailyMetrics.userId, auth.userId), eq(dailyMetrics.date, parsedDate.data)))
      .limit(1),
  ]);

  return NextResponse.json({
    date: parsedDate.data,
    logs,
    favorites,
    metrics: metricsRows[0] ?? { date: parsedDate.data, waterMl: 0, bodyweightKg: null },
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = foodLogCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid food log" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();

  const [created] = await db
    .insert(foodLogs)
    .values({
      userId: auth.userId,
      date: d.date,
      slot: d.slot,
      name: d.name,
      calories: d.calories,
      protein: d.protein,
      carbs: d.carbs,
      fat: d.fat,
      source: d.source,
    })
    .returning();

  if (d.saveToFavorites) {
    await db.insert(savedMeals).values({
      userId: auth.userId,
      name: d.name,
      calories: d.calories,
      protein: d.protein,
      carbs: d.carbs,
      fat: d.fat,
    });
  }

  return NextResponse.json({ log: created }, { status: 201 });
}
