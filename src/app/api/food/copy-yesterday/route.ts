import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { foodLogs } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { copyYesterdaySchema } from "@/lib/validation";

function previousDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = copyYesterdaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { date, slot } = parsed.data;
  const yest = previousDate(date);
  const db = await getDb();

  const yesterdayItems = await db
    .select()
    .from(foodLogs)
    .where(
      and(
        eq(foodLogs.userId, auth.userId),
        eq(foodLogs.date, yest),
        eq(foodLogs.slot, slot)
      )
    );

  if (yesterdayItems.length === 0) {
    return NextResponse.json(
      { error: `No ${slot} items found from yesterday (${yest}).` },
      { status: 404 }
    );
  }

  const inserted = await db
    .insert(foodLogs)
    .values(
      yesterdayItems.map((item) => ({
        userId: auth.userId,
        date,
        slot,
        name: item.name,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        source: "copy",
      }))
    )
    .returning();

  return NextResponse.json({ copiedCount: inserted.length, logs: inserted });
}
