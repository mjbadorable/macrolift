import { NextResponse } from "next/server";
import { getAuthenticatedUserId, getProfileStatus } from "@/lib/auth";

export async function GET() {
  const [userId, status] = await Promise.all([
    getAuthenticatedUserId(),
    getProfileStatus(),
  ]);

  return NextResponse.json({
    authenticated: Boolean(userId),
    needsSetup: status.needsSetup,
    name: status.name,
  });
}
