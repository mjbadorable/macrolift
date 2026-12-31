import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, DEFAULT_USER_ID } from "@/db";
import { userProfile } from "@/db/schema";
import { createSessionCookie, hashPasscode } from "@/lib/auth";
import { passcodeSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = passcodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid passcode" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const rows = await db
    .select({ passcodeHash: userProfile.passcodeHash })
    .from(userProfile)
    .where(eq(userProfile.id, DEFAULT_USER_ID))
    .limit(1);

  if (rows[0]?.passcodeHash) {
    return NextResponse.json(
      { error: "Passcode already configured. Please sign in." },
      { status: 409 }
    );
  }

  const passcodeHash = hashPasscode(parsed.data.passcode);
  await db
    .update(userProfile)
    .set({ passcodeHash, updatedAt: new Date() })
    .where(eq(userProfile.id, DEFAULT_USER_ID));

  await createSessionCookie(DEFAULT_USER_ID);
  return NextResponse.json({ ok: true });
}
