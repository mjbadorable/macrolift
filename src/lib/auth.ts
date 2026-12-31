import crypto from "node:crypto";
import { cookies } from "next/headers";
import { eq, and, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, DEFAULT_USER_ID } from "@/db";
import { sessions, userProfile } from "@/db/schema";

const SESSION_COOKIE = "budoklift_session";
const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000; // 1 year remember-device cookie

export function isCloudPinEnabled(): boolean {
  return Boolean(process.env.MACROLIFT_PIN && process.env.MACROLIFT_PIN.trim().length >= 4);
}

export function verifyCloudPin(pin: string): boolean {
  const expected = process.env.MACROLIFT_PIN?.trim();
  if (!expected) return false;
  const a = crypto.createHash("sha256").update(pin).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSessionCookie(userId: string = DEFAULT_USER_ID): Promise<void> {
  const db = await getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    tokenHash,
    userId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  await getDb();
  // Local dev (no MACROLIFT_PIN set): direct instant access
  if (!isCloudPinEnabled()) {
    return DEFAULT_USER_ID;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const rows = await db
    .select({ userId: sessions.userId })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  return rows[0]?.userId ?? null;
}

export async function requireAuth(): Promise<
  { userId: string; error: null } | { userId: null; error: NextResponse }
> {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return {
      userId: null,
      error: NextResponse.json({ error: "Device unlock required" }, { status: 401 }),
    };
  }
  return { userId, error: null };
}

export async function getProfileStatus() {
  const db = await getDb();
  const rows = await db
    .select({
      id: userProfile.id,
      name: userProfile.name,
      hasPasscode: userProfile.passcodeHash,
    })
    .from(userProfile)
    .where(eq(userProfile.id, DEFAULT_USER_ID))
    .limit(1);

  const profile = rows[0];
  return {
    name: profile?.name ?? "Marvin",
    needsSetup: !profile?.hasPasscode,
  };
}
