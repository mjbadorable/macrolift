import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, DEFAULT_USER_ID } from "@/db";
import { userProfile } from "@/db/schema";
import { createSessionCookie, hashPasscode, isCloudPinEnabled } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { passcodeSchema } from "@/lib/validation";

export async function POST(req: Request) {
  // Block setup endpoint completely whenever cloud PIN mode is active
  if (isCloudPinEnabled()) {
    return NextResponse.json(
      { error: "Setup is disabled when cloud PIN is configured." },
      { status: 403 }
    );
  }

  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  const rl = await checkRateLimit(`setup:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many setup attempts. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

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
