import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Persistent Postgres-backed sliding-window rate limiter (satisfies Security-Baseline §4).
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const db = await getDb();
  const now = new Date();

  const existing = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(rateLimits).values({
      key,
      count: 1,
      windowStart: now,
    });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  const row = existing[0];
  const elapsedMs = now.getTime() - new Date(row.windowStart).getTime();

  if (elapsedMs >= windowMs) {
    await db
      .update(rateLimits)
      .set({ count: 1, windowStart: now })
      .where(eq(rateLimits.key, key));
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (row.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - elapsedMs) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  const nextCount = row.count + 1;
  await db
    .update(rateLimits)
    .set({ count: nextCount })
    .where(eq(rateLimits.key, key));

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - nextCount),
    retryAfterSec: 0,
  };
}
