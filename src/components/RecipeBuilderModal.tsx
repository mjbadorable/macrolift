"use client";

import { useState, useEffect } from "react";
import { ChefHat, Plus, Trash2, X } from "lucide-react";
import { SCALE_FOODS_PER_100G, scaleMacrosByGrams } from "@/lib/nutrition";
import type { MealSlot } from "@/lib/types";
import { NumericInput } from "./NumericInput";
import { CustomSelect } from "./CustomSelect";

interface Ingredient {
  id: string;
  label: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface RecipeBuilderModalProps {
  open: boolean;
  date: string;
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
}

export function RecipeBuilderModal({
  open,
  date,
  onClose,
  onSaved,
}: RecipeBuilderModalProps) {
  const [recipeName, setRecipeName] = useState("");
  const [servings, setServings] = useState(4);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);

  // Quick ingredient adder
  const [selectedFoodId, setSelectedFoodId] = useState(SCALE_FOODS_PER_100G[1].id);
  const [addGrams, setAddGrams] = useState(500);
  const [alsoLogToday, setAlsoLogToday] = useState(false);
  const [slot, setSlot] = useState<MealSlot>("Lunch");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function addIngredient() {
    const food =
      SCALE_FOODS_PER_100G.find((f) => f.id === selectedFoodId) ?? SCALE_FOODS_PER_100G[0];
    if (addGrams <= 0) return;
    const scaled = scaleMacrosByGrams(food, addGrams);
    setIngredients((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        label: `${food.label} (${addGrams}g)`,
        grams: addGrams,
        ...scaled,
      },
    ]);
  }

  const batchTotals = ingredients.reduce(
    (acc, item) => ({
      cal: acc.cal + item.calories,
      p: acc.p + item.protein,
      c: acc.c + item.carbs,
      f: acc.f + item.fat,
    }),
    { cal: 0, p: 0, c: 0, f: 0 }
  );

  const safeServings = Math.max(1, servings);
  const perServing = {
    calories: Math.round(batchTotals.cal / safeServings),
    protein: Math.round(batchTotals.p / safeServings),
    carbs: Math.round(batchTotals.c / safeServings),
    fat: Math.round(batchTotals.f / safeServings),
  };

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!recipeName.trim() || ingredients.length === 0) return;
    setSaving(true);
    try {
      const label = `${recipeName.trim()} (1/${safeServings} batch)`;
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: label,
          ...perServing,
        }),
      });
      if (!res.ok) return;

      if (alsoLogToday) {
        await fetch("/api/food", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            slot,
            name: label,
            ...perServing,
            source: "favorite",
          }),
        });
      }

      setRecipeName("");
      setIngredients([]);
      setServings(4);
      await onSaved(
        alsoLogToday
          ? `🍲 Saved ${label} & logged 1 serving`
          : `🍲 Saved ${label} to My Meals`
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Meal Prep Recipe Builder"
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[86dvh] overflow-y-auto shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
            >
              <ChefHat className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Meal Prep Recipe Builder</div>
              <div className="text-xs bl-muted">Weigh batch ingredients → split by servings</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bl-card-2 flex items-center justify-center bl-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <label className="col-span-2 space-y-1">
            <span className="font-semibold bl-muted">Recipe Name</span>
            <input
              type="text"
              required
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              placeholder="e.g., High-Protein Chicken Adobo"
              className="w-full rounded-xl px-3 py-2 bl-card-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold bl-muted">Servings</span>
            <NumericInput
              value={servings}
              min={1}
              max={20}
              onChange={setServings}
              className="w-full text-center rounded-xl py-2 font-extrabold bl-card-2"
            />
          </label>
        </div>

        {/* Ingredient Adder */}
        <div className="bl-card-2 rounded-2xl p-3 space-y-2.5 text-xs">
          <div className="font-bold bl-muted">Add Batch Ingredient</div>
          <div className="flex gap-2">
            <CustomSelect
              value={selectedFoodId}
              onChange={setSelectedFoodId}
              surface="card"
              className="flex-1"
              options={SCALE_FOODS_PER_100G.map((f) => ({
                value: f.id,
                label: f.label,
              }))}
              ariaLabel="Select ingredient"
            />
            <NumericInput
              value={addGrams}
              max={5000}
              onChange={setAddGrams}
              ariaLabel="Ingredient grams"
              className="w-20 text-center rounded-xl py-2 font-bold bl-card"
            />
            <button
              type="button"
              onClick={addIngredient}
              aria-label="Add ingredient"
              className="px-3 rounded-xl font-extrabold text-slate-950 flex items-center justify-center"
              style={{ background: "var(--bl-accent)" }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {ingredients.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: "var(--bl-border)" }}>
              {ingredients.map((ing) => (
                <div key={ing.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{ing.label}</div>
                    <div className="bl-muted tabular-nums">
                      {ing.calories} kcal · P {ing.protein}g · C {ing.carbs}g · F {ing.fat}g
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setIngredients((prev) => prev.filter((x) => x.id !== ing.id))
                    }
                    aria-label={`Remove ${ing.label}`}
                    className="p-1.5 rounded-lg bl-muted hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Per-Serving Live Preview */}
        <div
          className="rounded-2xl p-3.5 space-y-2"
          style={{
            background: "var(--bl-accent-soft)",
            border: "1px solid rgba(16,185,129,0.28)",
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold" style={{ color: "var(--bl-accent)" }}>
              Per Serving (÷ {safeServings})
            </span>
            <span className="bl-muted tabular-nums">Batch: {batchTotals.cal} kcal</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="bl-card rounded-xl py-2">
              <div className="text-sm font-extrabold tabular-nums">{perServing.calories}</div>
              <div className="text-xs bl-muted">kcal</div>
            </div>
            <div className="bl-card rounded-xl py-2">
              <div className="text-sm font-extrabold text-emerald-400 tabular-nums">
                {perServing.protein}g
              </div>
              <div className="text-xs bl-muted">Protein</div>
            </div>
            <div className="bl-card rounded-xl py-2">
              <div className="text-sm font-extrabold text-sky-400 tabular-nums">
                {perServing.carbs}g
              </div>
              <div className="text-xs bl-muted">Carbs</div>
            </div>
            <div className="bl-card rounded-xl py-2">
              <div className="text-sm font-extrabold text-amber-400 tabular-nums">
                {perServing.fat}g
              </div>
              <div className="text-xs bl-muted">Fat</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <label className="flex items-center gap-1.5 bl-muted cursor-pointer">
            <input
              type="checkbox"
              checked={alsoLogToday}
              onChange={(e) => setAlsoLogToday(e.target.checked)}
              className="accent-emerald-500"
            />
            Also log 1 serving today
          </label>
          {alsoLogToday && (
            <CustomSelect
              value={slot}
              onChange={(v) => setSlot(v as MealSlot)}
              className="w-28"
              options={[
                { value: "Breakfast", label: "Breakfast" },
                { value: "Lunch", label: "Lunch" },
                { value: "Dinner", label: "Dinner" },
                { value: "Snacks", label: "Snacks" },
              ]}
              ariaLabel="Meal slot"
            />
          )}
        </div>

        <button
          type="submit"
          disabled={saving || ingredients.length === 0 || !recipeName.trim()}
          className="w-full py-3 rounded-2xl text-sm font-extrabold text-slate-950 disabled:opacity-50"
          style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
        >
          {saving ? "Saving..." : "Save Recipe to My Meals"}
        </button>
      </form>
    </div>
  );
}
