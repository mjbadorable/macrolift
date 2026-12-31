"use client";

import {
  Sparkles,
  Dumbbell,
  Droplets,
  Scale,
  Flame,
  ChevronRight,
  ChevronLeft,
  Target,
  Award,
  Star,
} from "lucide-react";
import type {
  ActiveSession,
  DailyMetrics,
  FoodLog,
  Profile,
  SavedMeal,
  WorkoutTemplate,
} from "@/lib/types";
import { kgToDisplay } from "@/lib/nutrition";
import type { TrainerStatus } from "@/lib/pokemon";

interface TodayViewProps {
  date: string;
  onDateChange: (nextDate: string) => void;
  profile: Profile;
  trainer: TrainerStatus;
  logs: FoodLog[];
  favorites: SavedMeal[];
  metrics: DailyMetrics;
  streakDays: number;
  activeSession: ActiveSession | null;
  templates: WorkoutTemplate[];
  onOpenTrainer: () => void;
  onOpenAiFood: () => void;
  onAddWater: () => void;
  onLogWeight: () => void;
  onOpenFoodTab: () => void;
  onQuickLogSuggestion: (meal: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => void;
  onStartOrResumeWorkout: (templateId?: number) => void;
}

const PROTEIN_BOOSTERS = [
  { name: "Whey Protein (1 scoop)", calories: 120, protein: 25, carbs: 3, fat: 1 },
  { name: "Grilled Chicken Breast (150g)", calories: 248, protein: 46, carbs: 0, fat: 5 },
  { name: "Canned Tuna in Water (1 can)", calories: 130, protein: 28, carbs: 0, fat: 1 },
  { name: "3x Boiled Eggs", calories: 216, protein: 18, carbs: 3, fat: 15 },
];

function shiftDate(iso: string, deltaDays: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function TodayView({
  date,
  onDateChange,
  profile,
  trainer,
  logs,
  favorites,
  metrics,
  streakDays,
  activeSession,
  templates,
  onOpenTrainer,
  onOpenAiFood,
  onAddWater,
  onLogWeight,
  onOpenFoodTab,
  onQuickLogSuggestion,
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
  const nextTemplate = templates.find((t) => t.isFavorite) ?? templates[0];

  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = shiftDate(todayIso, -1);
  const dayLabel =
    date === todayIso
      ? "Today"
      : date === yesterdayIso
      ? "Yesterday"
      : new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        });

  const remainingProtein = Math.max(0, profile.targetProtein - totals.p);
  const proteinSuggestions = (() => {
    if (remainingProtein < 15 || remaining < 100) return [];
    const pool = [
      ...favorites.map((f) => ({
        name: f.name,
        calories: f.calories,
        protein: f.protein,
        carbs: f.carbs,
        fat: f.fat,
      })),
      ...PROTEIN_BOOSTERS,
    ];
    const seen = new Set<string>();
    return pool
      .filter((item) => {
        const key = item.name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return item.protein >= 15 && item.calories <= remaining + 60;
      })
      .sort((a, b) => b.protein / Math.max(1, b.calories) - a.protein / Math.max(1, a.calories))
      .slice(0, 3);
  })();

  return (
    <div className="space-y-4">
      {/* Quick Day Switcher */}
      <div className="flex items-center justify-between bl-card rounded-2xl px-2 py-1.5">
        <button
          onClick={() => onDateChange(shiftDate(date, -1))}
          aria-label="Previous day"
          className="w-9 h-9 rounded-xl flex items-center justify-center bl-muted hover:text-emerald-400"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDateChange(todayIso)}
          className="text-xs font-extrabold tracking-tight px-3 py-1 rounded-lg hover:text-emerald-400"
        >
          {dayLabel}
          {date !== todayIso && (
            <span className="ml-1.5 text-emerald-400 font-semibold">· Tap for Today</span>
          )}
        </button>
        <button
          onClick={() => onDateChange(shiftDate(date, 1))}
          aria-label="Next day"
          className="w-9 h-9 rounded-xl flex items-center justify-center bl-muted hover:text-emerald-400"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Pokémon Trainer Account & XP Card */}
      <button
        onClick={onOpenTrainer}
        className="w-full bl-card bl-card-hover rounded-3xl p-4 text-left space-y-2.5 relative overflow-hidden"
        style={{
          borderColor: `${trainer.accent}44`,
          background: `linear-gradient(135deg, ${trainer.accent}18, var(--bl-surface))`,
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 bl-float shadow-sm"
              style={{
                background: `${trainer.accent}22`,
                border: `1px solid ${trainer.accent}55`,
              }}
            >
              {trainer.partnerEmoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black truncate">{profile.name}</span>
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-extrabold text-slate-950"
                  style={{ background: trainer.accent }}
                >
                  Lv.{trainer.level}
                </span>
              </div>
              <div className="text-xs bl-muted truncate">
                {trainer.partnerName} · {trainer.partnerTitle}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs font-extrabold text-amber-400 inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> {trainer.unlockedCount}/{trainer.badges.length}
            </div>
            <div className="text-xs bl-muted">Badges →</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 rounded-full overflow-hidden bg-slate-500/20">
            <div
              className="h-full rounded-full transition-all duration-700 bl-shimmer"
              style={{
                width: `${Math.max(5, trainer.progressPct)}%`,
                background: `linear-gradient(90deg, ${trainer.accent}, #84CC16)`,
              }}
            />
          </div>
          <div className="flex justify-between text-xs bl-muted tabular-nums">
            <span>{trainer.xp.toLocaleString()} XP</span>
            <span>
              {trainer.currentLevelXp}/{trainer.nextLevelXp} to Lv.{trainer.level + 1}
            </span>
          </div>
        </div>
      </button>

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

        {/* Hit Remaining Protein Suggestion Pill */}
        {proteinSuggestions.length > 0 && (
          <div className="pt-2 border-t space-y-2" style={{ borderColor: "var(--bl-border)" }}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <Target className="w-3.5 h-3.5" /> Need {remainingProtein}g protein in {remaining} kcal
              </span>
              <span className="bl-muted">1-tap add</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {proteinSuggestions.map((s) => (
                <button
                  key={s.name}
                  onClick={() => onQuickLogSuggestion(s)}
                  className="px-3 py-1.5 rounded-xl bl-card-2 text-xs font-semibold whitespace-nowrap shrink-0 hover:border-emerald-400/50 transition-colors"
                >
                  + {s.name} <span className="text-emerald-400 font-bold">({s.protein}g P)</span>
                </button>
              ))}
            </div>
          </div>
        )}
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
              {activeSession
                ? "Session In Progress"
                : nextTemplate?.isFavorite
                ? "⭐ Favorite Split"
                : "Ready To Train"}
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
