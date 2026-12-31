import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { savedMeals } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { savedMealCreateSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = savedMealCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid meal" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [created] = await db
    .insert(savedMeals)
    .values({
      userId: auth.userId,
      name: parsed.data.name,
      calories: parsed.data.calories,
      protein: parsed.data.protein,
      carbs: parsed.data.carbs,
      fat: parsed.data.fat,
    })
    .returning();

  return NextResponse.json({ meal: created }, { status: 201 });
}
