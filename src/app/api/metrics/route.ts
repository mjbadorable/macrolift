import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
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

  const initialWater = Math.max(0, d.waterMl ?? d.waterDeltaMl ?? 0);

  const [metric] = await db
    .insert(dailyMetrics)
    .values({
      userId: auth.userId,
      date: d.date,
      waterMl: initialWater,
      bodyweightKg: d.bodyweightKg ?? null,
    })
    .onConflictDoUpdate({
      target: [dailyMetrics.userId, dailyMetrics.date],
      set: {
        waterMl:
          d.waterMl !== undefined
            ? d.waterMl
            : d.waterDeltaMl !== undefined
            ? sql`GREATEST(0, ${dailyMetrics.waterMl} + ${d.waterDeltaMl})`
            : dailyMetrics.waterMl,
        bodyweightKg:
          d.bodyweightKg !== undefined ? d.bodyweightKg : dailyMetrics.bodyweightKg,
        updatedAt: new Date(),
      },
    })
    .returning();

  if (d.bodyweightKg !== undefined) {
    await db
      .update(userProfile)
      .set({ weightKg: d.bodyweightKg, updatedAt: new Date() })
      .where(eq(userProfile.id, auth.userId));
  }

  return NextResponse.json({ metrics: metric });
}
