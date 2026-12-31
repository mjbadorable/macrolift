import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { exerciseCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await getDb();
  const list = await db
    .select()
    .from(exercises)
    .where(eq(exercises.userId, auth.userId))
    .orderBy(asc(exercises.muscleGroup), asc(exercises.name));

  return NextResponse.json({ exercises: list });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = exerciseCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid exercise" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [created] = await db
    .insert(exercises)
    .values({
      userId: auth.userId,
      name: parsed.data.name,
      muscleGroup: parsed.data.muscleGroup,
      equipment: parsed.data.equipment,
      pinnedNote: parsed.data.pinnedNote,
      isCustom: true,
    })
    .returning();

  return NextResponse.json({ exercise: created }, { status: 201 });
}
