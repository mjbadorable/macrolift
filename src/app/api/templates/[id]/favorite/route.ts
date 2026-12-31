import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutTemplates } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function POST(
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
  const [existing] = await db
    .select()
    .from(workoutTemplates)
    .where(and(eq(workoutTemplates.id, numId), eq(workoutTemplates.userId, auth.userId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [updated] = await db
    .update(workoutTemplates)
    .set({ isFavorite: !existing.isFavorite })
    .where(eq(workoutTemplates.id, numId))
    .returning();

  return NextResponse.json({ template: updated });
}
