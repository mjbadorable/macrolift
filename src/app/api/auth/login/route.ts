import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, DEFAULT_USER_ID } from "@/db";
import { userProfile } from "@/db/schema";
import {
  createSessionCookie,
  isCloudPinEnabled,
  verifyCloudPin,
  verifyPasscode,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { passcodeSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  const [rlIp, rlAccount] = await Promise.all([
    checkRateLimit(`login:ip:${ip}`, 10, 15 * 60 * 1000),
    checkRateLimit(`login:account:${DEFAULT_USER_ID}`, 20, 15 * 60 * 1000),
  ]);
  if (!rlIp.allowed || !rlAccount.allowed) {
    const retry = Math.max(rlIp.retryAfterSec, rlAccount.retryAfterSec);
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${retry}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = passcodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid PIN" }, { status: 400 });
  }

  if (isCloudPinEnabled()) {
    if (!verifyCloudPin(parsed.data.passcode)) {
      return NextResponse.json({ error: "Incorrect PIN" }, { status: 401 });
    }
    await createSessionCookie(DEFAULT_USER_ID);
    return NextResponse.json({ ok: true });
  }

  const db = await getDb();
  const rows = await db
    .select({ passcodeHash: userProfile.passcodeHash })
    .from(userProfile)
    .where(eq(userProfile.id, DEFAULT_USER_ID))
    .limit(1);

  const storedHash = rows[0]?.passcodeHash;
  if (!storedHash || !verifyPasscode(parsed.data.passcode, storedHash)) {
    return NextResponse.json({ error: "Incorrect PIN" }, { status: 401 });
  }

  await createSessionCookie(DEFAULT_USER_ID);
  return NextResponse.json({ ok: true });
}
