import { describe, it, expect } from "vitest";
import {
  calculateBarbellPlates,
  calculateTargets,
  estimate1RM,
  estimateMealLocally,
  parseOpenFoodFactsProduct,
  scaleMacrosByGrams,
} from "./nutrition";

describe("nutrition domain utilities", () => {
  it("calculates cut/maintain/bulk targets using Mifflin-St Jeor", () => {
    const base = {
      age: 25,
      sex: "male" as const,
      heightCm: 172,
      weightKg: 74,
      activityLevel: "moderate" as const,
    };
    const cut = calculateTargets({ ...base, goalMode: "cut" });
    const maintain = calculateTargets({ ...base, goalMode: "maintain" });
    const bulk = calculateTargets({ ...base, goalMode: "bulk" });

    expect(cut.calories).toBeLessThan(maintain.calories);
    expect(bulk.calories).toBeGreaterThan(maintain.calories);
    expect(cut.protein).toBeGreaterThanOrEqual(150);
  });

  it("estimates Filipino meals accurately in local fallback mode", () => {
    const res = estimateMealLocally("1.5 cups white rice + 180g chicken inasal + atsara");
    expect(res.engine).toBe("local");
    expect(res.calories).toBeGreaterThan(500);
    expect(res.protein).toBeGreaterThan(35);
    expect(res.carbs).toBeGreaterThan(50);
  });

  it("computes Epley estimated 1RM", () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(70, 8)).toBeCloseTo(88.7, 1);
    expect(estimate1RM(0, 10)).toBe(0);
  });

  it("calculates barbell plates per side for kg and lbs", () => {
    const kgRes = calculateBarbellPlates(72.5, "kg");
    expect(kgRes.barWeight).toBe(20);
    expect(kgRes.achievableTotal).toBe(72.5);
    expect(kgRes.perSide).toEqual([
      { plate: 25, count: 1 },
      { plate: 1.25, count: 1 },
    ]);

    const lbsRes = calculateBarbellPlates(135, "lbs");
    expect(lbsRes.barWeight).toBe(45);
    expect(lbsRes.perSide).toEqual([{ plate: 45, count: 1 }]);
  });

  it("scales per-100g food macros accurately by grams on scale", () => {
    const scaled = scaleMacrosByGrams(
      { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
      180
    );
    expect(scaled).toEqual({ calories: 297, protein: 56, carbs: 0, fat: 6 });
  });

  it("parses Open Food Facts barcode product payloads cleanly", () => {
    const parsed = parseOpenFoodFactsProduct("4800016644801", {
      product_name: "Chunks in Water",
      brands: "Century Tuna",
      serving_size: "56 g",
      nutriments: {
        "energy-kcal_100g": 110,
        proteins_100g: 23,
        carbohydrates_100g: 0,
        fat_100g: 1.5,
      },
    });
    expect(parsed.name).toBe("Century Tuna Chunks in Water");
    expect(parsed.servingGrams).toBe(56);
    expect(parsed.per100g.protein).toBe(23);
  });
});
