import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Atomic Postgres-backed sliding-window rate limiter (eliminates TOCTOU races).
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const db = await getDb();
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);

  const [row] = await db
    .insert(rateLimits)
    .values({
      key,
      count: 1,
      windowStart: now,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.windowStart} <= ${cutoff} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${rateLimits.windowStart} <= ${cutoff} THEN ${now} ELSE ${rateLimits.windowStart} END`,
      },
    })
    .returning();

  const count = row?.count ?? 1;
  if (count > maxRequests) {
    const windowStartMs = row?.windowStart ? new Date(row.windowStart).getTime() : now.getTime();
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now.getTime() - windowStartMs)) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - count),
    retryAfterSec: 0,
  };
}
