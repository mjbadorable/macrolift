"use client";

import { Sparkles, Dumbbell, Droplets, Scale, Flame, ChevronRight } from "lucide-react";
import type { ActiveSession, DailyMetrics, FoodLog, Profile, WorkoutTemplate } from "@/lib/types";
import { kgToDisplay } from "@/lib/nutrition";

interface TodayViewProps {
  profile: Profile;
  logs: FoodLog[];
  metrics: DailyMetrics;
  streakDays: number;
  activeSession: ActiveSession | null;
  templates: WorkoutTemplate[];
  onOpenAiFood: () => void;
  onAddWater: () => void;
  onLogWeight: () => void;
  onOpenFoodTab: () => void;
  onStartOrResumeWorkout: (templateId?: number) => void;
}

export function TodayView({
  profile,
  logs,
  metrics,
  streakDays,
  activeSession,
  templates,
  onOpenAiFood,
  onAddWater,
  onLogWeight,
  onOpenFoodTab,
  onStartOrResumeWorkout,
}: TodayViewProps) {
  const totals = logs.reduce(
    (acc, item) => ({
      cal: acc.cal + item.calories,
      p: acc.p + item.protein,
      c: acc.c + item.carbs,
      f: acc.f + item.fat,
    }),
    { cal: 0, p: 0, c: 0, f: 0 }
  );

  const remaining = Math.max(0, profile.targetCalories - totals.cal);
  const calPct = Math.min(100, Math.round((totals.cal / Math.max(1, profile.targetCalories)) * 100));
  const dashOffset = 251.2 - (251.2 * calPct) / 100;

  const pPct = Math.min(100, Math.round((totals.p / Math.max(1, profile.targetProtein)) * 100));
  const cPct = Math.min(100, Math.round((totals.c / Math.max(1, profile.targetCarbs)) * 100));
  const fPct = Math.min(100, Math.round((totals.f / Math.max(1, profile.targetFat)) * 100));

  const waterL = (metrics.waterMl / 1000).toFixed(2);
  const waterGoalL = (profile.targetWaterMl / 1000).toFixed(1);
  const waterPct = Math.min(100, Math.round((metrics.waterMl / Math.max(1, profile.targetWaterMl)) * 100));

  const displayWeight = kgToDisplay(metrics.bodyweightKg ?? profile.weightKg, profile.unit);
  const nextTemplate = templates[0];

  return (
    <div className="space-y-4">
      {/* Bitalyze-inspired Calorie Ring & Macro Card */}
      <div className="bl-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider bl-muted">
            Daily Macros · {profile.goalMode.toUpperCase()}
          </div>
          <span
            className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1"
            style={{ background: "rgba(245,158,11,0.14)", color: "var(--bl-amber)" }}
          >
            <Flame className="w-3.5 h-3.5" /> {streakDays}d streak
          </span>
        </div>

        <div className="flex items-center gap-5">
          <div className="relative w-28 h-28 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="var(--bl-accent)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset={dashOffset.toFixed(1)}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-lg font-extrabold leading-none tabular-nums">
                {remaining}
              </span>
              <span className="text-xs bl-muted mt-1">kcal left</span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex items-baseline justify-between">
              <span className="text-xs bl-muted">Eaten</span>
              <span className="text-sm font-extrabold tabular-nums">
                {totals.cal}{" "}
                <span className="text-xs font-normal bl-muted">/ {profile.targetCalories}</span>
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-emerald-400">Protein</span>
                <span className="tabular-nums">
                  {totals.p} / {profile.targetProtein}g
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-slate-500/20">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${pPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-sky-400">Carbs</span>
                <span className="tabular-nums">
                  {totals.c} / {profile.targetCarbs}g
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-slate-500/20">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-500"
                  style={{ width: `${cPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-amber-400">Fat</span>
                <span className="tabular-nums">
                  {totals.f} / {profile.targetFat}g
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-slate-500/20">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${fPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onOpenAiFood}
            className="py-2.5 px-3 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95"
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            <Sparkles className="w-4 h-4" /> AI Food Scan
          </button>
          <button
            onClick={() => onStartOrResumeWorkout(nextTemplate?.id)}
            className="py-2.5 px-3 rounded-2xl text-xs font-bold bl-card-2 flex items-center justify-center gap-1.5 hover:opacity-90"
          >
            <Dumbbell className="w-4 h-4 text-lime-400" />
            {activeSession ? `Resume ${activeSession.name}` : `Start ${nextTemplate?.name ?? "Workout"}`}
          </button>
        </div>
      </div>

      {/* Water & Bodyweight Widgets */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onAddWater}
          className="bl-card rounded-2xl p-3.5 text-left space-y-2 hover:border-sky-400/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="bl-muted flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-400" /> Water
            </span>
            <span className="text-sky-400 font-bold">+250ml</span>
          </div>
          <div className="text-lg font-extrabold tabular-nums">
            {waterL} <span className="text-xs font-normal bl-muted">/ {waterGoalL}L</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden bg-slate-500/20">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>
        </button>

        <button
          onClick={onLogWeight}
          className="bl-card rounded-2xl p-3.5 text-left space-y-2 hover:border-emerald-400/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="bl-muted flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-emerald-400" /> Weight
            </span>
            <span className="text-emerald-400 font-semibold">Tap to log</span>
          </div>
          <div className="text-lg font-extrabold tabular-nums">
            {displayWeight}{" "}
            <span className="text-xs font-normal bl-muted">{profile.unit}</span>
          </div>
          <div className="text-xs bl-muted">
            {metrics.bodyweightKg ? "Logged today" : "Using latest weight"}
          </div>
        </button>
      </div>

      {/* Scheduled / Active Workout Card */}
      <div className="bl-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-lime-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-lime-400">
              {activeSession ? "Session In Progress" : "Ready To Train"}
            </span>
          </div>
          <div className="text-sm font-extrabold mt-0.5 truncate">
            {activeSession ? activeSession.name : nextTemplate?.name ?? "Custom Workout"}
          </div>
          <div className="text-xs bl-muted truncate">
            {activeSession
              ? `${activeSession.exercises.length} exercises active`
              : nextTemplate?.focus ?? "Log sets, reps & rest timer"}
          </div>
        </div>
        <button
          onClick={() => onStartOrResumeWorkout(nextTemplate?.id)}
          className="px-4 py-2 rounded-xl text-xs font-extrabold text-slate-950 shrink-0"
          style={{ background: "var(--bl-lime)" }}
        >
          {activeSession ? "Resume →" : "Go →"}
        </button>
      </div>

      {/* Recent Meals */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider bl-muted">
            Today&apos;s Intake
          </span>
          <button
            onClick={onOpenFoodTab}
            className="text-xs font-semibold inline-flex items-center gap-0.5"
            style={{ color: "var(--bl-accent)" }}
          >
            See all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {logs.length === 0 ? (
          <div className="bl-card rounded-2xl p-5 text-center space-y-2">
            <div className="text-xs bl-muted">No meals logged for today yet.</div>
            <button
              onClick={onOpenAiFood}
              className="text-xs font-bold"
              style={{ color: "var(--bl-accent)" }}
            >
              + Log your first meal
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="bl-card rounded-2xl px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{m.name}</div>
                  <div className="text-xs bl-muted">
                    {m.slot} · P {m.protein}g · C {m.carbs}g · F {m.fat}g
                  </div>
                </div>
                <span className="text-xs font-extrabold tabular-nums shrink-0">
                  {m.calories} kcal
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
