export type GoalMode = "cut" | "maintain" | "bulk";
export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export interface TargetCalcInput {
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goalMode: GoalMode;
}

export interface CalculatedTargets {
  tdee: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Mifflin-St Jeor TDEE + gym-oriented macro split (high protein ~2.1g/kg).
 */
export function calculateTargets(input: TargetCalcInput): CalculatedTargets {
  const bmr =
    10 * input.weightKg +
    6.25 * input.heightCm -
    5 * input.age +
    (input.sex === "male" ? 5 : -161);

  const tdee = Math.round(bmr * (ACTIVITY_MULTIPLIERS[input.activityLevel] ?? 1.55));
  const delta = input.goalMode === "cut" ? -400 : input.goalMode === "bulk" ? 300 : 0;
  const calories = Math.max(1200, Math.round((tdee + delta) / 10) * 10);

  const protein = Math.round(input.weightKg * 2.1);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(50, Math.round((calories - protein * 4 - fat * 9) / 4));

  return { tdee, calories, protein, carbs, fat };
}

/**
 * Epley estimated 1RM formula.
 */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function kgToDisplay(kg: number, unit: "kg" | "lbs"): number {
  if (unit === "lbs") return Math.round(kg * 2.20462 * 10) / 10;
  return Math.round(kg * 10) / 10;
}

export function displayToKg(value: number, unit: "kg" | "lbs"): number {
  if (unit === "lbs") return Math.round((value / 2.20462) * 100) / 100;
  return Math.round(value * 100) / 100;
}

export interface PlateBreakdown {
  barWeight: number;
  perSide: Array<{ plate: number; count: number }>;
  achievableTotal: number;
  remainder: number;
}

/**
 * Calculates barbell plates needed per side for a target total weight.
 */
export function calculateBarbellPlates(
  targetTotal: number,
  unit: "kg" | "lbs",
  customBarWeight?: number
): PlateBreakdown {
  const barWeight = customBarWeight ?? (unit === "kg" ? 20 : 45);
  const plates = unit === "kg" ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];

  if (targetTotal <= barWeight) {
    return { barWeight, perSide: [], achievableTotal: barWeight, remainder: 0 };
  }

  let remainingPerSide = (targetTotal - barWeight) / 2;
  const perSide: Array<{ plate: number; count: number }> = [];
  let loadedPerSide = 0;

  for (const plate of plates) {
    const count = Math.floor((remainingPerSide + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ plate, count });
      loadedPerSide += plate * count;
      remainingPerSide -= plate * count;
    }
  }

  const achievableTotal = Math.round((barWeight + loadedPerSide * 2) * 100) / 100;
  const remainder = Math.max(0, Math.round((targetTotal - achievableTotal) * 100) / 100);
  return { barWeight, perSide, achievableTotal, remainder };
}

export interface EstimatedMeal {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  engine: "gemini" | "local";
  confidenceNote: string;
  detectedGrams?: number;
  per100g?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface Per100gFood {
  id: string;
  label: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const SCALE_FOODS_PER_100G: Per100gFood[] = [
  { id: "white-rice", label: "Cooked White Rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { id: "chicken-breast", label: "Grilled Chicken Breast", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: "chicken-adobo", label: "Chicken Adobo", calories: 226, protein: 24, carbs: 4, fat: 12 },
  { id: "chicken-inasal", label: "Chicken Inasal", calories: 215, protein: 25, carbs: 2.5, fat: 11.5 },
  { id: "grilled-bangus", label: "Grilled Bangus", calories: 186, protein: 20, carbs: 1, fat: 11 },
  { id: "lean-beef", label: "Lean Beef / Tapa", calories: 210, protein: 26, carbs: 1.5, fat: 10.5 },
  { id: "pork-sinigang", label: "Pork Sinigang (Lean)", calories: 160, protein: 15, carbs: 5, fat: 9 },
  { id: "oats", label: "Rolled Oats (Dry)", calories: 380, protein: 13.5, carbs: 66, fat: 6.5 },
  { id: "banana", label: "Lakatan Banana", calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
  { id: "sweet-potato", label: "Boiled Kamote", calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
];

export function scaleMacrosByGrams(
  per100g: { calories: number; protein: number; carbs: number; fat: number },
  grams: number
) {
  const factor = Math.max(0, grams) / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein: Math.round(per100g.protein * factor),
    carbs: Math.round(per100g.carbs * factor),
    fat: Math.round(per100g.fat * factor),
  };
}

export interface ParsedBarcodeProduct {
  barcode: string;
  name: string;
  brand: string;
  servingGrams: number;
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export function parseOpenFoodFactsProduct(
  barcode: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  product: Record<string, any>
): ParsedBarcodeProduct {
  const nut = product.nutriments ?? {};
  const rawName = String(product.product_name || product.generic_name || "Packaged Food").trim();
  const brand = String(product.brands || "").split(",")[0]?.trim() || "";
  const fullName = brand && !rawName.toLowerCase().includes(brand.toLowerCase())
    ? `${brand} ${rawName}`.slice(0, 80)
    : rawName.slice(0, 80);

  // Extract serving grams if available (e.g., "50 g" or "155g"), default 100g
  const servingStr = String(product.serving_size || "");
  const servingMatch = servingStr.match(/(\d+(?:\.\d+)?)\s*g\b/i);
  const servingGrams = servingMatch ? Math.max(1, Math.round(Number(servingMatch[1]))) : 100;

  const cal100 = Number(nut["energy-kcal_100g"] ?? nut["energy-kcal"] ?? 0) || 0;
  const p100 = Number(nut["proteins_100g"] ?? nut["proteins"] ?? 0) || 0;
  const c100 = Number(nut["carbohydrates_100g"] ?? nut["carbohydrates"] ?? 0) || 0;
  const f100 = Number(nut["fat_100g"] ?? nut["fat"] ?? 0) || 0;

  return {
    barcode,
    name: fullName,
    brand,
    servingGrams,
    per100g: {
      calories: Math.round(cal100 * 10) / 10,
      protein: Math.round(p100 * 10) / 10,
      carbs: Math.round(c100 * 10) / 10,
      fat: Math.round(f100 * 10) / 10,
    },
  };
}

interface FoodEntry {
  keywords: string[];
  label: string;
  cal: number;
  p: number;
  c: number;
  f: number;
}

const PINOY_AND_STAPLE_DB: FoodEntry[] = [
  { keywords: ["garlic rice", "sinangag"], label: "Garlic Rice (1 cup)", cal: 240, p: 4, c: 45, f: 5 },
  { keywords: ["white rice", "rice", "kanin"], label: "White Rice (1 cup)", cal: 205, p: 4, c: 45, f: 0 },
  { keywords: ["brown rice"], label: "Brown Rice (1 cup)", cal: 215, p: 5, c: 45, f: 2 },
  { keywords: ["chicken adobo", "adobo"], label: "Chicken Adobo (150g)", cal: 340, p: 36, c: 6, f: 18 },
  { keywords: ["chicken inasal", "inasal"], label: "Chicken Inasal (Paa)", cal: 335, p: 38, c: 4, f: 18 },
  { keywords: ["tapsilog"], label: "Beef Tapsilog Bowl", cal: 680, p: 38, c: 66, f: 26 },
  { keywords: ["tocilog"], label: "Tocilog Bowl", cal: 650, p: 28, c: 74, f: 25 },
  { keywords: ["longsilog"], label: "Longsilog Bowl", cal: 710, p: 26, c: 68, f: 35 },
  { keywords: ["sinigang"], label: "Pork Sinigang (1 bowl)", cal: 350, p: 28, c: 12, f: 21 },
  { keywords: ["tinola"], label: "Chicken Tinola (1 bowl)", cal: 260, p: 30, c: 10, f: 11 },
  { keywords: ["sisig"], label: "Pork Sisig (1 serving)", cal: 460, p: 26, c: 8, f: 36 },
  { keywords: ["kare-kare", "kare kare"], label: "Kare-Kare (1 bowl)", cal: 440, p: 28, c: 20, f: 28 },
  { keywords: ["lechon kawali", "lechon"], label: "Lechon Kawali (150g)", cal: 490, p: 30, c: 2, f: 40 },
  { keywords: ["bangus"], label: "Grilled Bangus (150g)", cal: 280, p: 30, c: 2, f: 16 },
  { keywords: ["tilapia"], label: "Grilled Tilapia (150g)", cal: 195, p: 36, c: 0, f: 4 },
  { keywords: ["chicken breast", "chicken"], label: "Chicken Breast (150g)", cal: 248, p: 46, c: 0, f: 5 },
  { keywords: ["beef", "steak", "tapa"], label: "Lean Beef (150g)", cal: 310, p: 38, c: 2, f: 16 },
  { keywords: ["tuna"], label: "Canned Tuna in Water", cal: 130, p: 28, c: 0, f: 1 },
  { keywords: ["egg", "eggs", "itlog"], label: "Egg (1 large)", cal: 72, p: 6, c: 1, f: 5 },
  { keywords: ["whey", "protein shake", "shake"], label: "Whey Protein (1 scoop)", cal: 120, p: 25, c: 3, f: 1 },
  { keywords: ["banana", "saging", "lakatan"], label: "Lakatan Banana", cal: 105, p: 1, c: 27, f: 0 },
  { keywords: ["oats", "oatmeal"], label: "Oats (50g dry)", cal: 190, p: 7, c: 33, f: 3 },
  { keywords: ["peanut butter"], label: "Peanut Butter (1 tbsp)", cal: 95, p: 4, c: 3, f: 8 },
  { keywords: ["bread", "pandesal"], label: "Pandesal / Bread (2 pcs)", cal: 160, p: 5, c: 30, f: 2 },
  { keywords: ["atsara", "ensalada", "salad", "veggies"], label: "Veggies / Atsara Side", cal: 45, p: 1, c: 10, f: 0 },
];

/**
 * Smart local Filipino & fitness staple estimator used when GEMINI_API_KEY is not configured.
 */
export function estimateMealLocally(rawPrompt: string): EstimatedMeal {
  const prompt = rawPrompt.trim();
  const segments = prompt
    .toLowerCase()
    .split(/\+|,| and | with /g)
    .map((s) => s.trim())
    .filter(Boolean);

  let totalCal = 0;
  let totalP = 0;
  let totalC = 0;
  let totalF = 0;
  const matchedLabels: string[] = [];

  for (const seg of segments) {
    const match = PINOY_AND_STAPLE_DB.find((item) =>
      item.keywords.some((kw) => seg.includes(kw))
    );
    if (!match) continue;

    // Extract optional multiplier (e.g., "1.5 cups", "3x", "200g")
    let mult = 1;
    const gramMatch = seg.match(/(\d+(?:\.\d+)?)\s*g\b/);
    const numMatch = seg.match(/\b(\d+(?:\.\d+)?)\s*(?:x|cups?|cup|pcs?|scoops?|boiled|fried|sunny)?\b/);
    if (gramMatch) {
      mult = Math.max(0.25, Math.min(5, Number(gramMatch[1]) / 150));
    } else if (numMatch) {
      const val = Number(numMatch[1]);
      if (val > 0 && val <= 10) mult = val;
    }

    totalCal += match.cal * mult;
    totalP += match.p * mult;
    totalC += match.c * mult;
    totalF += match.f * mult;
    matchedLabels.push(match.label);
  }

  if (matchedLabels.length === 0) {
    return {
      name: prompt.slice(0, 60) || "Custom Meal",
      calories: 420,
      protein: 28,
      carbs: 45,
      fat: 14,
      engine: "local",
      confidenceNote:
        "Local fallback estimate — adjust macros freely or add GEMINI_API_KEY in .env.local for live AI scanning.",
    };
  }

  return {
    name: prompt.length <= 60 ? prompt : matchedLabels.join(" + ").slice(0, 60),
    calories: Math.round(totalCal),
    protein: Math.round(totalP),
    carbs: Math.round(totalC),
    fat: Math.round(totalF),
    engine: "local",
    confidenceNote:
      "Estimated with local Pinoy & staple database (add GEMINI_API_KEY in .env.local for Gemini Vision photo/text AI).",
  };
}
