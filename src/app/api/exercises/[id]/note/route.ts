import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { exerciseNoteUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const exerciseId = Number(id);
  if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
    return NextResponse.json({ error: "Invalid exercise ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = exerciseNoteUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note" }, { status: 400 });
  }

  const db = await getDb();
  const updated = await db
    .update(exercises)
    .set({ pinnedNote: parsed.data.pinnedNote })
    .where(and(eq(exercises.id, exerciseId), eq(exercises.userId, auth.userId)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ exercise: updated[0] });
}
