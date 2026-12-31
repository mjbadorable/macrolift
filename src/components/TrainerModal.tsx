"use client";

import { useState, useEffect } from "react";
import { X, Award, Sparkles, Check } from "lucide-react";
import type { Profile, StarterId } from "@/lib/types";
import { STARTER_LINES, type TrainerStatus } from "@/lib/pokemon";

interface TrainerModalProps {
  open: boolean;
  profile: Profile;
  trainer: TrainerStatus;
  onClose: () => void;
  onProfileUpdated: (p: Profile, msg: string) => void;
}

export function TrainerModal({
  open,
  profile,
  trainer,
  onClose,
  onProfileUpdated,
}: TrainerModalProps) {
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setNameDraft(profile.name);
  }, [open, profile.name]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function saveTrainer(patch: { name?: string; trainerStarter?: StarterId }, msg: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { profile?: Profile };
      if (res.ok && data.profile) {
        onProfileUpdated(data.profile, msg);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(5px)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trainer Card and Gym Badges"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[86dvh] overflow-y-auto shadow-2xl bl-page-enter"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-md bl-float"
              style={{
                background: `linear-gradient(135deg, ${trainer.accent}33, ${trainer.accent}15)`,
                border: `1px solid ${trainer.accent}55`,
              }}
            >
              {trainer.partnerEmoji}
            </div>
            <div>
              <div className="text-sm font-black tracking-tight flex items-center gap-1.5">
                Trainer Card <span className="text-xs bl-muted font-mono">#001</span>
              </div>
              <div className="text-xs bl-muted">
                Lv.{trainer.level} {trainer.partnerName} · {trainer.partnerTitle}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bl-card-2 flex items-center justify-center bl-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trainer XP & Evolution Banner */}
        <div
          className="rounded-2xl p-4 space-y-3 relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${trainer.accent}22, rgba(16,185,129,0.08))`,
            border: `1px solid ${trainer.accent}44`,
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider bl-muted">
                Stage {trainer.evolutionStage}/3 Partner
              </div>
              <div className="text-lg font-black">{trainer.partnerName}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-extrabold" style={{ color: trainer.accent }}>
                LEVEL {trainer.level}
              </div>
              <div className="text-xs bl-muted tabular-nums">
                {trainer.xp.toLocaleString()} Total XP
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs bl-muted tabular-nums">
              <span>XP to Lv.{trainer.level + 1}</span>
              <span>
                {trainer.currentLevelXp} / {trainer.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden bg-slate-500/20">
              <div
                className="h-full rounded-full transition-all duration-700 bl-shimmer"
                style={{
                  width: `${Math.max(6, trainer.progressPct)}%`,
                  background: `linear-gradient(90deg, ${trainer.accent}, #84CC16)`,
                }}
              />
            </div>
          </div>

          <div className="text-xs bl-muted flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {trainer.level < 5
                ? `Evolves at Level 5 (${5 - trainer.level} levels to go!)`
                : trainer.level < 10
                ? `Final Evolution at Level 10 (${10 - trainer.level} levels to go!)`
                : "Max Evolution reached — MacroLift Champion!"}
            </span>
          </div>
        </div>

        {/* Trainer Name Editor */}
        <div className="bl-card-2 rounded-2xl p-3 space-y-2 text-xs">
          <label className="font-bold bl-muted block">Trainer Account Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={40}
              className="flex-1 rounded-xl px-3 py-2 bl-card font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={saving || !nameDraft.trim() || nameDraft.trim() === profile.name}
              onClick={() =>
                void saveTrainer({ name: nameDraft.trim() }, "Updated Trainer name!")
              }
              className="px-3.5 py-2 rounded-xl font-extrabold text-slate-950 disabled:opacity-40"
              style={{ background: "var(--bl-accent)" }}
            >
              Save
            </button>
          </div>
        </div>

        {/* Starter Partner Selector */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider bl-muted px-1">
            Choose Your Starter Partner
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(STARTER_LINES) as StarterId[]).map((id) => {
              const line = STARTER_LINES[id];
              const active = profile.trainerStarter === id;
              const stageIdx = trainer.level >= 10 ? 2 : trainer.level >= 5 ? 1 : 0;
              const preview = line.stages[stageIdx];
              return (
                <button
                  key={id}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void saveTrainer(
                      { trainerStarter: id },
                      `${preview.emoji} ${preview.name} is now your partner!`
                    )
                  }
                  className="rounded-2xl p-2.5 text-center space-y-1 transition-all bl-card-hover relative"
                  style={{
                    background: active ? `${line.accent}22` : "var(--bl-surface-2)",
                    border: `1.5px solid ${active ? line.accent : "var(--bl-border)"}`,
                  }}
                >
                  {active && (
                    <span
                      className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-slate-950"
                      style={{ background: line.accent }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  <div className="text-xl">{preview.emoji}</div>
                  <div className="text-xs font-extrabold truncate">{preview.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Gym Badges Case */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-bold uppercase tracking-wider bl-muted flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" /> Gym Badge Case
            </span>
            <span className="font-extrabold text-emerald-400">
              {trainer.unlockedCount} / {trainer.badges.length} Unlocked
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {trainer.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl p-3 flex items-center gap-2.5 transition-all ${
                  badge.unlocked ? "bl-badge-glow" : "opacity-55 grayscale"
                }`}
                style={{
                  background: badge.unlocked ? `${badge.color}18` : "var(--bl-surface-2)",
                  border: `1px solid ${badge.unlocked ? `${badge.color}55` : "var(--bl-border)"}`,
                }}
              >
                <div className="text-xl shrink-0">{badge.icon}</div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{badge.name}</div>
                  <div className="text-xs bl-muted truncate">{badge.requirement}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center text-xs bl-muted">
          Earn XP: Meal (+15) · Workout (+120) · PR (+50) · Streak (+30/d) · Starred Split (+25)
        </div>
      </div>
    </div>
  );
}
