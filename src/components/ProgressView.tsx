"use client";

import { useState } from "react";
import type { Profile, ProgressData } from "@/lib/types";
import { kgToDisplay } from "@/lib/nutrition";
import { CustomSelect } from "./CustomSelect";

interface ProgressViewProps {
  profile: Profile;
  progress: ProgressData | null;
  days: number;
  onDaysChange: (d: number) => void;
}

export function ProgressView({
  profile,
  progress,
  days,
  onDaysChange,
}: ProgressViewProps) {
  const exerciseNames = Object.keys(progress?.liftProgression ?? {});
  const [selectedEx, setSelectedEx] = useState<string>(
    exerciseNames[0] ?? "Incline Dumbbell Press"
  );

  if (!progress) {
    return (
      <div className="bl-card rounded-2xl p-6 text-center text-xs bl-muted">
        Loading progress charts...
      </div>
    );
  }

  // Bodyweight SVG coordinates
  const bw = progress.bodyweightTrend;
  const bwPoints = (() => {
    if (bw.length === 0) return "";
    const vals = bw.map((p) => p.weightKg);
    const min = Math.min(...vals) - 0.5;
    const max = Math.max(...vals) + 0.5;
    const span = Math.max(0.5, max - min);
    return bw
      .map((p, idx) => {
        const x = bw.length === 1 ? 140 : 12 + (idx / (bw.length - 1)) * 256;
        const y = 68 - ((p.weightKg - min) / span) * 54;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  })();

  const bwFirst = bw[0]?.weightKg;
  const bwLast = bw[bw.length - 1]?.weightKg;
  const bwDelta =
    bwFirst !== undefined && bwLast !== undefined
      ? Math.round(kgToDisplay(bwLast - bwFirst, profile.unit) * 10) / 10
      : 0;

  // Lift progression points
  const activeEx = exerciseNames.includes(selectedEx)
    ? selectedEx
    : exerciseNames[0] ?? "";
  const liftSeries = progress.liftProgression[activeEx] ?? [];
  const liftPoints = (() => {
    if (liftSeries.length === 0) return "";
    const vals = liftSeries.map((p) => p.est1rm);
    const min = Math.min(...vals) - 2;
    const max = Math.max(...vals) + 2;
    const span = Math.max(1, max - min);
    return liftSeries
      .map((p, idx) => {
        const x =
          liftSeries.length === 1 ? 140 : 12 + (idx / (liftSeries.length - 1)) * 256;
        const y = 58 - ((p.est1rm - min) / span) * 44;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  })();
  const latest1RM = liftSeries[liftSeries.length - 1]?.est1rm ?? 0;

  // Workout calendar (last 21 days)
  const trainedSet = new Set(progress.workoutDates);
  const last21 = Array.from({ length: 21 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (20 - i));
    return {
      iso: d.toISOString().slice(0, 10),
      dayNum: d.getDate(),
      trained: trainedSet.has(d.toISOString().slice(0, 10)),
    };
  });

  // Nutrition bars (last 7 logged days) + Rolling 7-day averages
  const nutBars = progress.nutritionTrend.slice(-7);
  const avg7Cal = nutBars.length
    ? Math.round(nutBars.reduce((sum, b) => sum + b.calories, 0) / nutBars.length)
    : 0;
  const avg7Protein = nutBars.length
    ? Math.round(nutBars.reduce((sum, b) => sum + b.protein, 0) / nutBars.length)
    : 0;
  const calDelta7 = avg7Cal - profile.targetCalories;
  const proteinAdherence = Math.min(
    100,
    Math.round((avg7Protein / Math.max(1, profile.targetProtein)) * 100)
  );
  const proteinHitDays = nutBars.filter(
    (b) => b.protein >= profile.targetProtein * 0.9
  ).length;
  const workoutsLast7 = last21.slice(-7).filter((d) => d.trained).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Progress</h2>
          <p className="text-xs bl-muted">
            {progress.streakDays}d streak · {progress.totalWorkouts} completed workouts
          </p>
        </div>
        <div className="inline-flex rounded-xl p-0.5 bl-card text-xs">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => onDaysChange(d)}
              className={`px-2.5 py-1 rounded-lg font-bold ${
                days === d ? "text-slate-950" : "bl-muted"
              }`}
              style={{ background: days === d ? "var(--bl-accent)" : "transparent" }}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      {/* Weekly Check-In Summary Card */}
      <div
        className="rounded-2xl p-4 space-y-2.5"
        style={{
          background: "var(--bl-accent-soft)",
          border: "1px solid rgba(16,185,129,0.28)",
        }}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold uppercase tracking-wider" style={{ color: "var(--bl-accent)" }}>
            Weekly Check-In Recap
          </span>
          <span className="bl-muted font-semibold">Last 7 days</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bl-card rounded-xl p-2.5">
            <div className="text-sm font-extrabold tabular-nums">
              {proteinHitDays}/{Math.max(1, nutBars.length)}d
            </div>
            <div className="text-xs bl-muted">Protein Hit</div>
          </div>
          <div className="bl-card rounded-xl p-2.5">
            <div className="text-sm font-extrabold text-emerald-400 tabular-nums">
              {workoutsLast7}
            </div>
            <div className="text-xs bl-muted">Workouts</div>
          </div>
          <div className="bl-card rounded-xl p-2.5">
            <div className="text-sm font-extrabold tabular-nums">
              {bwDelta > 0 ? `+${bwDelta}` : bwDelta} {profile.unit}
            </div>
            <div className="text-xs bl-muted">Weight Δ</div>
          </div>
        </div>
      </div>

      {/* Rolling 7-Day Calorie & Protein Average */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bl-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="bl-muted font-medium">7-Day Avg Kcal</span>
            {nutBars.length > 0 && (
              <span
                className={`font-bold tabular-nums ${
                  Math.abs(calDelta7) <= 150 ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {calDelta7 > 0 ? `+${calDelta7}` : calDelta7}
              </span>
            )}
          </div>
          <div className="text-lg font-extrabold tabular-nums">
            {avg7Cal || "—"} <span className="text-xs font-normal bl-muted">kcal/day</span>
          </div>
          <div className="text-xs bl-muted">
            Target: {profile.targetCalories} · {nutBars.length}d logged
          </div>
        </div>

        <div className="bl-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="bl-muted font-medium">7-Day Avg Protein</span>
            {nutBars.length > 0 && (
              <span className="font-bold text-emerald-400 tabular-nums">
                {proteinAdherence}%
              </span>
            )}
          </div>
          <div className="text-lg font-extrabold tabular-nums text-emerald-400">
            {avg7Protein || "—"} <span className="text-xs font-normal bl-muted">g/day</span>
          </div>
          <div className="text-xs bl-muted">Target: {profile.targetProtein}g/day</div>
        </div>
      </div>

      {/* Bodyweight Trend */}
      <div className="bl-card rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs bl-muted">Bodyweight Trend</div>
            <div className="text-base font-extrabold tabular-nums">
              {kgToDisplay(bwLast ?? profile.weightKg, profile.unit)} {profile.unit}{" "}
              <span className="text-xs font-semibold text-emerald-400">
                {bwDelta > 0 ? `+${bwDelta}` : bwDelta} {profile.unit}
              </span>
            </div>
          </div>
          <span
            className="text-xs px-2.5 py-0.5 rounded-full font-semibold"
            style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
          >
            {bw.length} logs
          </span>
        </div>

        {bw.length > 0 ? (
          <svg
            viewBox="0 0 280 76"
            className="w-full h-24"
            role="img"
            aria-label={`Bodyweight trend chart, latest ${kgToDisplay(bwLast ?? profile.weightKg, profile.unit)} ${profile.unit}`}
          >
            <polyline
              fill="none"
              stroke="var(--bl-accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={bwPoints}
            />
          </svg>
        ) : (
          <div className="text-xs bl-muted py-4 text-center">
            Log your weight on Today Hub to see your trend line.
          </div>
        )}
      </div>

      {/* Calorie & Protein Consistency */}
      <div className="bl-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold">Calorie Consistency</span>
          <span className="bl-muted">Target: {profile.targetCalories} kcal</span>
        </div>
        {nutBars.length > 0 ? (
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {nutBars.map((bar) => {
              const h = Math.min(
                100,
                Math.max(15, Math.round((bar.calories / (profile.targetCalories * 1.2)) * 100))
              );
              const over = bar.calories > profile.targetCalories + 100;
              return (
                <div
                  key={bar.date}
                  className="flex flex-col items-center gap-1 h-full justify-end"
                  title={`${bar.date}: ${bar.calories} kcal · ${bar.protein}g P`}
                >
                  <div
                    className="w-full rounded-t-lg transition-all"
                    style={{
                      height: `${h}%`,
                      background: over ? "var(--bl-amber)" : "var(--bl-accent)",
                    }}
                  />
                  <span className="text-xs bl-muted">{bar.date.slice(8)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-xs bl-muted py-4 text-center">No nutrition logs in range.</div>
        )}
      </div>

      {/* Strength Progression (Est. 1RM) */}
      <div className="bl-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs bl-muted">Strength · Est. 1RM</div>
            <div className="text-base font-extrabold tabular-nums">
              {kgToDisplay(latest1RM, profile.unit)} {profile.unit}
            </div>
          </div>
          {exerciseNames.length > 0 && (
            <CustomSelect
              value={activeEx}
              onChange={setSelectedEx}
              options={exerciseNames.map((name) => ({ value: name, label: name }))}
              className="w-44"
              align="right"
              ariaLabel="Select exercise"
            />
          )}
        </div>

        {liftSeries.length > 0 ? (
          <svg
            viewBox="0 0 280 68"
            className="w-full h-20"
            role="img"
            aria-label={`${activeEx} estimated 1RM progression chart, latest ${kgToDisplay(latest1RM, profile.unit)} ${profile.unit}`}
          >
            <polyline
              fill="none"
              stroke="var(--bl-lime-stroke, #84CC16)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={liftPoints}
            />
          </svg>
        ) : (
          <div className="text-xs bl-muted py-4 text-center">
            Complete a workout session to track your estimated 1RM curve.
          </div>
        )}
      </div>

      {/* Workout Consistency Calendar (Last 21 Days) */}
      <div className="bl-card rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold">Last 21 Days Activity</span>
          <span className="text-emerald-400 font-semibold">
            {last21.filter((d) => d.trained).length} sessions
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {last21.map((d) => (
            <div
              key={d.iso}
              className="py-2 rounded-xl font-bold"
              style={{
                background: d.trained ? "var(--bl-accent-soft)" : "var(--bl-surface-2)",
                color: d.trained ? "var(--bl-accent)" : "var(--bl-muted)",
              }}
            >
              {d.dayNum}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
