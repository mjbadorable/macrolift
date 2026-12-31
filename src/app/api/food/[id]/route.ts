import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { foodLogs } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { foodLogUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = foodLogUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid food update" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(foodLogs)
    .where(and(eq(foodLogs.id, numId), eq(foodLogs.userId, auth.userId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const d = parsed.data;
  const [updated] = await db
    .update(foodLogs)
    .set({
      slot: d.slot ?? existing.slot,
      name: d.name ?? existing.name,
      calories: d.calories ?? existing.calories,
      protein: d.protein ?? existing.protein,
      carbs: d.carbs ?? existing.carbs,
      fat: d.fat ?? existing.fat,
    })
    .where(and(eq(foodLogs.id, numId), eq(foodLogs.userId, auth.userId)))
    .returning();

  return NextResponse.json({ log: updated });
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
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const db = await getDb();
  const deleted = await db
    .delete(foodLogs)
    .where(and(eq(foodLogs.id, numId), eq(foodLogs.userId, auth.userId)))
    .returning({ id: foodLogs.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
