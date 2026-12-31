import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyMetrics, userProfile } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { dailyMetricUpdateSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = dailyMetricUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid metrics payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();

  const existing = await db
    .select()
    .from(dailyMetrics)
    .where(and(eq(dailyMetrics.userId, auth.userId), eq(dailyMetrics.date, d.date)))
    .limit(1);

  let metric;
  if (existing.length === 0) {
    const nextWater = Math.max(0, d.waterMl ?? d.waterDeltaMl ?? 0);
    [metric] = await db
      .insert(dailyMetrics)
      .values({
        userId: auth.userId,
        date: d.date,
        waterMl: nextWater,
        bodyweightKg: d.bodyweightKg ?? null,
      })
      .returning();
  } else {
    const row = existing[0];
    const nextWater =
      d.waterMl !== undefined
        ? d.waterMl
        : d.waterDeltaMl !== undefined
        ? Math.max(0, row.waterMl + d.waterDeltaMl)
        : row.waterMl;

    [metric] = await db
      .update(dailyMetrics)
      .set({
        waterMl: nextWater,
        bodyweightKg: d.bodyweightKg !== undefined ? d.bodyweightKg : row.bodyweightKg,
        updatedAt: new Date(),
      })
      .where(eq(dailyMetrics.id, row.id))
      .returning();
  }

  if (d.bodyweightKg !== undefined) {
    await db
      .update(userProfile)
      .set({ weightKg: d.bodyweightKg, updatedAt: new Date() })
      .where(eq(userProfile.id, auth.userId));
  }

  return NextResponse.json({ metrics: metric });
}
