"use client";

import { useState } from "react";
import { Sparkles, PenLine, Copy, Plus, Trash2, Pencil, X, BookmarkCheck, Scale, ScanBarcode } from "lucide-react";
import type { FoodLog, MealSlot, Profile, SavedMeal } from "@/lib/types";
import type { FoodModalMode } from "./AiFoodModal";
import { CustomSelect } from "./CustomSelect";

interface FoodViewProps {
  date: string;
  onDateChange: (d: string) => void;
  profile: Profile;
  logs: FoodLog[];
  favorites: SavedMeal[];
  onOpenModal: (mode: FoodModalMode, slot: MealSlot) => void;
  onLogFavorite: (meal: SavedMeal) => void;
  onDeleteLog: (id: number) => void;
  onCopyYesterday: (slot: MealSlot) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

const SLOTS: MealSlot[] = ["Breakfast", "Lunch", "Dinner", "Snacks"];

export function FoodView({
  date,
  onDateChange,
  profile,
  logs,
  favorites,
  onOpenModal,
  onLogFavorite,
  onDeleteLog,
  onCopyYesterday,
  onRefresh,
  onToast,
}: FoodViewProps) {
  // Edit Logged Food modal state
  const [editingLog, setEditingLog] = useState<FoodLog | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Manage My Meals modal state
  const [manageFavsOpen, setManageFavsOpen] = useState(false);
  const [editingFav, setEditingFav] = useState<SavedMeal | null>(null);

  const totals = logs.reduce(
    (acc, m) => ({
      cal: acc.cal + m.calories,
      p: acc.p + m.protein,
      c: acc.c + m.carbs,
      f: acc.f + m.fat,
    }),
    { cal: 0, p: 0, c: 0, f: 0 }
  );

  async function saveEditedLog(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLog) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/food/${editingLog.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot: editingLog.slot,
          name: editingLog.name.trim(),
          calories: Math.max(0, Math.round(editingLog.calories)),
          protein: Math.max(0, Math.round(editingLog.protein)),
          carbs: Math.max(0, Math.round(editingLog.carbs)),
          fat: Math.max(0, Math.round(editingLog.fat)),
        }),
      });
      if (res.ok) {
        setEditingLog(null);
        onToast("✓ Meal updated");
        await onRefresh();
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function saveEditedFav(e: React.FormEvent) {
    e.preventDefault();
    if (!editingFav) return;
    const res = await fetch(`/api/favorites/${editingFav.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingFav.name.trim(),
        calories: Math.max(0, Math.round(editingFav.calories)),
        protein: Math.max(0, Math.round(editingFav.protein)),
        carbs: Math.max(0, Math.round(editingFav.carbs)),
        fat: Math.max(0, Math.round(editingFav.fat)),
      }),
    });
    if (res.ok) {
      setEditingFav(null);
      onToast("✓ Saved meal updated");
      await onRefresh();
    }
  }

  async function deleteFavorite(id: number) {
    const res = await fetch(`/api/favorites/${id}`, { method: "DELETE" });
    if (res.ok) {
      onToast("Removed from My Meals");
      await onRefresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Food Log</h2>
          <p className="text-xs bl-muted tabular-nums">
            {totals.cal} / {profile.targetCalories} kcal · P {totals.p}g · C {totals.c}g · F {totals.f}g
          </p>
        </div>
        <input
          type="date"
          aria-label="Food log date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className="rounded-xl px-3 py-2 text-xs font-semibold bl-card"
        />
      </div>

      {/* Quick Entry Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          onClick={() => onOpenModal("scale", "Lunch")}
          className="py-2.5 px-1.5 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1"
          style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
        >
          <Scale className="w-3.5 h-3.5 shrink-0" /> Scale
        </button>
        <button
          onClick={() => onOpenModal("barcode", "Snacks")}
          className="py-2.5 px-1.5 rounded-2xl text-xs font-bold bl-card flex items-center justify-center gap-1 hover:border-emerald-400/50"
        >
          <ScanBarcode className="w-3.5 h-3.5 text-lime-400 shrink-0" /> Barcode
        </button>
        <button
          onClick={() => onOpenModal("ai", "Lunch")}
          className="py-2.5 px-1.5 rounded-2xl text-xs font-bold bl-card flex items-center justify-center gap-1 hover:border-emerald-400/50"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> AI Meal
        </button>
        <button
          onClick={() => onOpenModal("manual", "Snacks")}
          className="py-2.5 px-1.5 rounded-2xl text-xs font-bold bl-card flex items-center justify-center gap-1 hover:border-emerald-400/50"
        >
          <PenLine className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Manual
        </button>
      </div>

      {/* My Meals (1-Tap Re-log) + Manage Button */}
      {favorites.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider bl-muted">
              My Meals (1-Tap Re-log)
            </span>
            <button
              onClick={() => setManageFavsOpen(true)}
              className="text-xs font-bold text-emerald-400 hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {favorites.map((meal) => (
              <button
                key={meal.id}
                onClick={() => onLogFavorite(meal)}
                className="bl-card rounded-2xl px-3.5 py-2.5 shrink-0 text-left hover:border-emerald-400/60 transition-colors"
              >
                <div className="text-xs font-bold whitespace-nowrap">{meal.name}</div>
                <div className="text-xs bl-muted whitespace-nowrap tabular-nums">
                  {meal.calories} kcal · {meal.protein}g P
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Meal Slots with Copy Yesterday + Edit/Delete */}
      <div className="space-y-3">
        {SLOTS.map((slot) => {
          const items = logs.filter((m) => m.slot === slot);
          const slotCal = items.reduce((s, x) => s + x.calories, 0);

          return (
            <div key={slot} className="bl-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold">{slot}</span>
                  <span className="text-xs bl-muted tabular-nums">{slotCal} kcal</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onCopyYesterday(slot)}
                    title={`Copy yesterday's ${slot}`}
                    className="px-2 py-1 rounded-lg bl-card-2 text-xs font-semibold bl-muted hover:text-emerald-400 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Yesterday
                  </button>
                  <button
                    onClick={() => onOpenModal("ai", slot)}
                    className="w-7 h-7 rounded-lg bl-card-2 flex items-center justify-center"
                    style={{ color: "var(--bl-accent)" }}
                    aria-label={`Add to ${slot}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="text-xs bl-muted italic">No items logged yet</div>
              ) : (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 pt-2 border-t"
                      style={{ borderColor: "var(--bl-border)" }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{item.name}</div>
                        <div className="text-xs bl-muted tabular-nums">
                          P {item.protein}g · C {item.carbs}g · F {item.fat}g
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold tabular-nums mr-1">
                          {item.calories}
                        </span>
                        <button
                          onClick={() => setEditingLog(item)}
                          className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center bl-muted hover:text-emerald-400"
                          aria-label={`Edit ${item.name}`}
                          title="Edit meal"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteLog(item.id)}
                          className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center bl-muted hover:text-rose-400"
                          aria-label={`Delete ${item.name}`}
                          title="Delete meal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit Logged Meal Modal */}
      {editingLog && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
          onClick={() => setEditingLog(null)}
        >
          <form
            onSubmit={saveEditedLog}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bl-card rounded-3xl p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">Edit Logged Meal</div>
              <button
                type="button"
                onClick={() => setEditingLog(null)}
                className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold bl-muted">Meal Name</label>
              <input
                type="text"
                required
                value={editingLog.name}
                onChange={(e) => setEditingLog({ ...editingLog, name: e.target.value })}
                className="w-full rounded-xl px-3 py-2 text-xs bl-card-2"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold bl-muted">Meal Slot</label>
              <CustomSelect
                value={editingLog.slot}
                onChange={(v) => setEditingLog({ ...editingLog, slot: v as MealSlot })}
                options={SLOTS.map((s) => ({ value: s, label: s }))}
                ariaLabel="Meal slot"
              />
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs">
              <label className="space-y-1 text-center">
                <span className="bl-muted">kcal</span>
                <input
                  type="number"
                  min={0}
                  value={editingLog.calories}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, calories: Number(e.target.value) || 0 })
                  }
                  className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                />
              </label>
              <label className="space-y-1 text-center">
                <span className="text-emerald-400">Protein</span>
                <input
                  type="number"
                  min={0}
                  value={editingLog.protein}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, protein: Number(e.target.value) || 0 })
                  }
                  className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                />
              </label>
              <label className="space-y-1 text-center">
                <span className="text-sky-400">Carbs</span>
                <input
                  type="number"
                  min={0}
                  value={editingLog.carbs}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, carbs: Number(e.target.value) || 0 })
                  }
                  className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                />
              </label>
              <label className="space-y-1 text-center">
                <span className="text-amber-400">Fat</span>
                <input
                  type="number"
                  min={0}
                  value={editingLog.fat}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, fat: Number(e.target.value) || 0 })
                  }
                  className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full py-2.5 rounded-2xl text-xs font-extrabold text-slate-950"
              style={{ background: "var(--bl-accent)" }}
            >
              {savingEdit ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      )}

      {/* Manage My Meals Modal */}
      {manageFavsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
          onClick={() => {
            setManageFavsOpen(false);
            setEditingFav(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-emerald-400" />
                <div className="text-sm font-extrabold">Manage My Meals</div>
              </div>
              <button
                onClick={() => {
                  setManageFavsOpen(false);
                  setEditingFav(null);
                }}
                className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingFav ? (
              <form onSubmit={saveEditedFav} className="space-y-3">
                <input
                  type="text"
                  required
                  value={editingFav.name}
                  onChange={(e) => setEditingFav({ ...editingFav, name: e.target.value })}
                  className="w-full rounded-xl px-3 py-2 text-xs bl-card-2"
                />
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <label className="space-y-1 text-center">
                    <span className="bl-muted">kcal</span>
                    <input
                      type="number"
                      min={0}
                      value={editingFav.calories}
                      onChange={(e) =>
                        setEditingFav({
                          ...editingFav,
                          calories: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                    />
                  </label>
                  <label className="space-y-1 text-center">
                    <span className="text-emerald-400">Protein</span>
                    <input
                      type="number"
                      min={0}
                      value={editingFav.protein}
                      onChange={(e) =>
                        setEditingFav({
                          ...editingFav,
                          protein: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                    />
                  </label>
                  <label className="space-y-1 text-center">
                    <span className="text-sky-400">Carbs</span>
                    <input
                      type="number"
                      min={0}
                      value={editingFav.carbs}
                      onChange={(e) =>
                        setEditingFav({
                          ...editingFav,
                          carbs: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                    />
                  </label>
                  <label className="space-y-1 text-center">
                    <span className="text-amber-400">Fat</span>
                    <input
                      type="number"
                      min={0}
                      value={editingFav.fat}
                      onChange={(e) =>
                        setEditingFav({
                          ...editingFav,
                          fat: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full text-center rounded-xl py-2 font-bold bl-card-2"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditingFav(null)}
                    className="py-2 rounded-xl bl-card-2 font-bold"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="py-2 rounded-xl font-extrabold text-slate-950"
                    style={{ background: "var(--bl-accent)" }}
                  >
                    Save Meal
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-2">
                {favorites.length === 0 ? (
                  <div className="text-xs bl-muted text-center py-4">
                    No saved meals yet. Check &ldquo;Save to My Meals&rdquo; when logging food!
                  </div>
                ) : (
                  favorites.map((meal) => (
                    <div
                      key={meal.id}
                      className="bl-card-2 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{meal.name}</div>
                        <div className="bl-muted tabular-nums">
                          {meal.calories} kcal · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setEditingFav(meal)}
                          className="p-1.5 rounded-lg bl-card bl-muted hover:text-emerald-400"
                          title="Edit saved meal"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => void deleteFavorite(meal.id)}
                          className="p-1.5 rounded-lg bl-card bl-muted hover:text-rose-400"
                          title="Delete saved meal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
