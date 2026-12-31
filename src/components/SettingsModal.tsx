"use client";

import { useState } from "react";
import { X, Download, Smartphone, Calculator, Sun, Moon, Trash2, AlertTriangle } from "lucide-react";
import type { GoalMode, Profile } from "@/lib/types";
import { CustomSelect } from "./CustomSelect";
import { NumericInput } from "./NumericInput";

interface SettingsModalProps {
  open: boolean;
  profile: Profile;
  onClose: () => void;
  onUpdated: (p: Profile, msg: string) => void;
  onOpenInstallGuide: () => void;
  onDataCleared: (msg: string) => Promise<void>;
}

export function SettingsModal({
  open,
  profile,
  onClose,
  onUpdated,
  onOpenInstallGuide,
  onDataCleared,
}: SettingsModalProps) {
  const [goalMode, setGoalMode] = useState<GoalMode>(profile.goalMode);
  const [age, setAge] = useState(profile.age);
  const [sex, setSex] = useState<"male" | "female">(profile.sex);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [activityLevel, setActivityLevel] = useState(profile.activityLevel);
  const [targetCalories, setTargetCalories] = useState(profile.targetCalories);
  const [targetProtein, setTargetProtein] = useState(profile.targetProtein);
  const [targetCarbs, setTargetCarbs] = useState(profile.targetCarbs);
  const [targetFat, setTargetFat] = useState(profile.targetFat);
  const [restTimerSec, setRestTimerSec] = useState(profile.restTimerSec);
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState<"logs_only" | "full" | null>(null);
  const [clearing, setClearing] = useState(false);

  if (!open) return null;

  async function handleClearData(scope: "logs_only" | "full") {
    setClearing(true);
    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      });
      if (res.ok) {
        setConfirmClear(null);
        await onDataCleared(
          scope === "full"
            ? "🧹 Cleared all logs & saved meals"
            : "🧹 Cleared daily logs & workout history (kept splits & My Meals)"
        );
        onClose();
      }
    } finally {
      setClearing(false);
    }
  }

  async function savePatch(payload: Record<string, unknown>, msg: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { profile?: Profile };
      if (res.ok && data.profile) {
        setTargetCalories(data.profile.targetCalories);
        setTargetProtein(data.profile.targetProtein);
        setTargetCarbs(data.profile.targetCarbs);
        setTargetFat(data.profile.targetFat);
        onUpdated(data.profile, msg);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-2 sm:p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[86dvh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-base font-extrabold">Targets &amp; Settings</div>
            <div className="text-xs bl-muted">TDEE calculator, units, theme &amp; backup</div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TDEE Goal Calculator */}
        <div className="bl-card-2 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-emerald-400" /> TDEE Goal Calculator
            </span>
            <span className="bl-muted">Mifflin-St Jeor</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bl-card text-xs">
            {(["cut", "maintain", "bulk"] as GoalMode[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setGoalMode(g);
                  void savePatch(
                    {
                      goalMode: g,
                      age,
                      sex,
                      heightCm,
                      weightKg,
                      activityLevel,
                      recalculateFromTdee: true,
                    },
                    `Recalculated targets for ${g.toUpperCase()}`
                  );
                }}
                className={`py-1.5 rounded-lg font-bold capitalize ${
                  goalMode === g ? "text-slate-950" : "bl-muted"
                }`}
                style={{ background: goalMode === g ? "var(--bl-accent)" : "transparent" }}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label className="space-y-1">
              <span className="bl-muted">Age</span>
              <NumericInput
                value={age}
                onChange={setAge}
                max={100}
                placeholder="25"
                className="w-full rounded-xl px-2.5 py-2 bl-card font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="bl-muted">Height (cm)</span>
              <NumericInput
                value={heightCm}
                onChange={setHeightCm}
                max={250}
                placeholder="172"
                className="w-full rounded-xl px-2.5 py-2 bl-card font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="bl-muted">Weight (kg)</span>
              <NumericInput
                value={weightKg}
                onChange={setWeightKg}
                allowDecimal
                max={300}
                placeholder="74.2"
                className="w-full rounded-xl px-2.5 py-2 bl-card font-bold"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <CustomSelect
              value={sex}
              onChange={(v) => setSex(v as "male" | "female")}
              surface="card"
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
              ariaLabel="Sex"
            />
            <CustomSelect
              value={activityLevel}
              onChange={(v) => setActivityLevel(v as Profile["activityLevel"])}
              surface="card"
              options={[
                { value: "sedentary", label: "Sedentary" },
                { value: "light", label: "Light (1-2x/wk)" },
                { value: "moderate", label: "Moderate (3-5x/wk)" },
                { value: "active", label: "Active (6-7x/wk)" },
              ]}
              ariaLabel="Activity level"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void savePatch(
                {
                  goalMode,
                  age,
                  sex,
                  heightCm,
                  weightKg,
                  activityLevel,
                  recalculateFromTdee: true,
                },
                "Recalculated daily targets from TDEE"
              )
            }
            className="w-full py-2 rounded-xl text-xs font-bold text-slate-950"
            style={{ background: "var(--bl-accent)" }}
          >
            Auto-Calculate Targets
          </button>
        </div>

        {/* Manual Macro Targets Override */}
        <div className="bl-card-2 rounded-2xl p-3.5 space-y-2.5 text-xs">
          <div className="font-bold">Manual Daily Targets Override</div>
          <div className="grid grid-cols-4 gap-2">
            <label className="space-y-1 text-center">
              <span className="bl-muted">kcal</span>
              <NumericInput
                value={targetCalories}
                onChange={setTargetCalories}
                max={8000}
                className="w-full text-center rounded-xl py-2 bl-card font-bold"
              />
            </label>
            <label className="space-y-1 text-center">
              <span className="text-emerald-400">Protein</span>
              <NumericInput
                value={targetProtein}
                onChange={setTargetProtein}
                max={500}
                className="w-full text-center rounded-xl py-2 bl-card font-bold"
              />
            </label>
            <label className="space-y-1 text-center">
              <span className="text-sky-400">Carbs</span>
              <NumericInput
                value={targetCarbs}
                onChange={setTargetCarbs}
                max={1000}
                className="w-full text-center rounded-xl py-2 bl-card font-bold"
              />
            </label>
            <label className="space-y-1 text-center">
              <span className="text-amber-400">Fat</span>
              <NumericInput
                value={targetFat}
                onChange={setTargetFat}
                max={300}
                className="w-full text-center rounded-xl py-2 bl-card font-bold"
              />
            </label>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void savePatch(
                { targetCalories, targetProtein, targetCarbs, targetFat, restTimerSec },
                "Saved manual targets"
              )
            }
            className="w-full py-2 rounded-xl bl-card font-bold hover:border-emerald-400/50"
          >
            Save Manual Targets
          </button>
        </div>

        {/* Preferences */}
        <div className="bl-card-2 rounded-2xl p-3.5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold">Weight Units</div>
              <div className="bl-muted">kg or lbs across all lifts</div>
            </div>
            <button
              type="button"
              onClick={() =>
                void savePatch(
                  { unit: profile.unit === "kg" ? "lbs" : "kg" },
                  `Switched units to ${profile.unit === "kg" ? "LBS" : "KG"}`
                )
              }
              className="px-3.5 py-1.5 rounded-xl bl-card font-extrabold"
            >
              {profile.unit.toUpperCase()}
            </button>
          </div>

          <div
            className="flex items-center justify-between pt-2.5 border-t"
            style={{ borderColor: "var(--bl-border)" }}
          >
            <div>
              <div className="font-bold">Theme</div>
              <div className="bl-muted">Dark-first or crisp Light mode</div>
            </div>
            <button
              type="button"
              onClick={() =>
                void savePatch(
                  { theme: profile.theme === "dark" ? "light" : "dark" },
                  `Switched to ${profile.theme === "dark" ? "Light" : "Dark"} mode`
                )
              }
              className="px-3 py-1.5 rounded-xl bl-card font-bold inline-flex items-center gap-1.5"
            >
              {profile.theme === "dark" ? (
                <>
                  <Moon className="w-3.5 h-3.5" /> Dark
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" /> Light
                </>
              )}
            </button>
          </div>

          <div
            className="flex items-center justify-between pt-2.5 border-t"
            style={{ borderColor: "var(--bl-border)" }}
          >
            <div>
              <div className="font-bold">Default Rest Timer</div>
              <div className="bl-muted">Seconds after checking off a set</div>
            </div>
            <CustomSelect
              value={String(restTimerSec)}
              onChange={(v) => {
                const sec = Number(v);
                setRestTimerSec(sec);
                void savePatch({ restTimerSec: sec }, `Rest timer set to ${sec}s`);
              }}
              surface="card"
              align="right"
              className="w-24"
              options={[
                { value: "60", label: "60s" },
                { value: "90", label: "90s" },
                { value: "120", label: "120s" },
                { value: "180", label: "180s" },
              ]}
              ariaLabel="Default rest timer"
            />
          </div>
        </div>

        {/* Data Ownership Backup + Lock */}
        <div className="bl-card-2 rounded-2xl p-3.5 space-y-2.5 text-xs">
          <div className="font-bold">Data Ownership &amp; Backup</div>
          <div className="grid grid-cols-2 gap-2">
            <a
              href="/api/export?format=json"
              className="py-2 rounded-xl bl-card font-bold flex items-center justify-center gap-1.5 hover:border-emerald-400/50"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </a>
            <a
              href="/api/export?format=csv"
              className="py-2 rounded-xl bl-card font-bold flex items-center justify-center gap-1.5 hover:border-emerald-400/50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenInstallGuide();
          }}
          className="w-full py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          style={{
            background: "var(--bl-accent-soft)",
            color: "var(--bl-accent)",
            border: "1px solid rgba(16,185,129,0.28)",
          }}
        >
          <Smartphone className="w-3.5 h-3.5" /> Install on Phone (iOS &amp; Android Guide)
        </button>

        {/* Danger Zone: Clear Data with 2-step confirmation */}
        <div className="rounded-2xl p-3.5 space-y-2.5 text-xs bg-rose-500/10 border border-rose-500/25">
          <div className="font-extrabold text-rose-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Clear Data
          </div>
          <p className="bl-muted">
            Wipe sample or past entries to start fresh. Your workout splits &amp; exercise library stay safe.
          </p>

          {confirmClear ? (
            <div className="space-y-2 pt-1">
              <div className="font-bold text-rose-400">
                {confirmClear === "full"
                  ? "Confirm: Delete all logs, history AND My Meals?"
                  : "Confirm: Delete all daily food logs, metrics & workout sessions?"}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => setConfirmClear(null)}
                  className="py-2 rounded-xl bl-card font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => void handleClearData(confirmClear)}
                  className="py-2 rounded-xl bg-rose-500 text-white font-extrabold"
                >
                  {clearing ? "Clearing..." : "Yes, Clear Now"}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear("logs_only")}
                className="py-2 px-2 rounded-xl bl-card font-bold text-rose-400 flex items-center justify-center gap-1 hover:border-rose-400/50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Logs
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear("full")}
                className="py-2 px-2 rounded-xl bg-rose-500/20 font-bold text-rose-400 flex items-center justify-center gap-1 hover:bg-rose-500/30"
              >
                <Trash2 className="w-3.5 h-3.5" /> Fresh Start
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
