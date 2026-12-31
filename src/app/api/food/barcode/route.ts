import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { parseOpenFoodFactsProduct } from "@/lib/nutrition";

const barcodeParamSchema = z
  .string()
  .trim()
  .regex(/^\d{8,14}$/, "Barcode must be 8 to 14 digits");

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const rl = await checkRateLimit(`barcode:${auth.userId}`, 60, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Barcode lookup limit reached. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rawCode = searchParams.get("code") ?? "";
  const parsed = barcodeParamSchema.safeParse(rawCode);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid barcode" },
      { status: 400 }
    );
  }

  const code = parsed.data;
  try {
    // Hardcoded Open Food Facts host allowlist (zero SSRF risk)
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,generic_name,brands,serving_size,nutriments`,
      {
        headers: {
          "User-Agent": "MacroLift/1.0 (Personal Fitness PWA)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Product not found in Open Food Facts database." },
        { status: 404 }
      );
    }

    const json = (await res.json()) as {
      status?: number;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      product?: Record<string, any>;
    };

    if (json.status !== 1 || !json.product) {
      return NextResponse.json(
        { error: "Barcode not found. Try AI Meal Scan on the nutrition label instead." },
        { status: 404 }
      );
    }

    const product = parseOpenFoodFactsProduct(code, json.product);
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json(
      { error: "Could not reach Open Food Facts right now. Try again shortly." },
      { status: 502 }
    );
  }
}
