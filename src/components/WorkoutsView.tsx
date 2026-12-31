"use client";

import { useState, useEffect } from "react";
import {
  Dumbbell,
  Play,
  Plus,
  Check,
  Timer,
  Trophy,
  StickyNote,
  ArrowLeft,
  X,
  Trash2,
  Pencil,
  Disc,
  Sparkles,
  Search,
  ArrowLeftRight,
  ChevronRight,
  ChevronDown,
  FolderOpen,
  Star,
} from "lucide-react";
import type {
  ActiveSession,
  Exercise,
  Profile,
  SessionHistoryItem,
  SetType,
  WorkoutTemplate,
} from "@/lib/types";
import { displayToKg, kgToDisplay } from "@/lib/nutrition";
import { PlateCalculatorModal } from "./PlateCalculatorModal";
import { CustomSelect } from "./CustomSelect";

interface WorkoutsViewProps {
  profile: Profile;
  templates: WorkoutTemplate[];
  exercises: Exercise[];
  activeSession: ActiveSession | null;
  history: SessionHistoryItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

interface WorkoutSummary {
  name: string;
  durationSec: number;
  totalVolDisplay: number;
  doneSets: number;
  prs: Array<{ exerciseName: string; weightDisplay: number; reps: number }>;
}

interface SessionDetailData {
  id: number;
  name: string;
  completedAt: string | null;
  durationSec: number;
  totalVolumeKg: number;
  completedSets: number;
  prCount: number;
  exercises: Array<{
    exerciseId: number;
    name: string;
    muscleGroup: string;
    sets: Array<{
      id: number;
      setNumber: number;
      weightKg: number;
      reps: number;
      setType: string;
      completed: boolean;
      isPr: boolean;
    }>;
  }>;
}

const SET_TYPE_ORDER: SetType[] = ["normal", "warmup", "dropset", "failure"];

function nextSetType(current: SetType | string): SetType {
  const idx = SET_TYPE_ORDER.indexOf(current as SetType);
  return SET_TYPE_ORDER[(idx + 1) % SET_TYPE_ORDER.length];
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playRestBeep() {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([180, 80, 180]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Audio blocked by browser autoplay policy — safe to ignore
  }
}

export function WorkoutsView({
  profile,
  templates,
  exercises,
  activeSession,
  history,
  onRefresh,
  onToast,
}: WorkoutsViewProps) {
  const [view, setView] = useState<"list" | "live">(activeSession ? "live" : "list");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restSec, setRestSec] = useState(0);
  const [restActive, setRestActive] = useState(false);

  // Pinned Note inline editor
  const [editingNoteExId, setEditingNoteExId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Plate Calculator modal
  const [plateCalc, setPlateCalc] = useState<{ open: boolean; weight: number }>({
    open: false,
    weight: 60,
  });

  // Add Exercise & Swap Exercise Mid-Workout modals
  const [showAddExToSession, setShowAddExToSession] = useState(false);
  const [swapTargetEx, setSwapTargetEx] = useState<{
    exerciseId: number;
    name: string;
    muscleGroup: string;
  } | null>(null);
  const [exSearch, setExSearch] = useState("");

  // History Session Detail modal
  const [historyDetail, setHistoryDetail] = useState<SessionDetailData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Post-Workout Summary modal & 2-step discard confirmation
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Create / Edit Template modal & collapsed folder state
  const [showTplModal, setShowTplModal] = useState(false);
  const [editingTplId, setEditingTplId] = useState<number | null>(null);
  const [tplName, setTplName] = useState("");
  const [tplFocus, setTplFocus] = useState("");
  const [tplFolder, setTplFolder] = useState("");
  const [selectedExIds, setSelectedExIds] = useState<number[]>([]);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  // Create Custom Exercise modal
  const [showExModal, setShowExModal] = useState(false);
  const [exName, setExName] = useState("");
  const [exMuscle, setExMuscle] = useState("Chest");
  const [exEquip, setExEquip] = useState("Dumbbell");
  const [exNote, setExNote] = useState("");

  useEffect(() => {
    if (!activeSession) return;
    const updateElapsed = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - new Date(activeSession.startedAt).getTime()) / 1000)
      );
      setElapsedSec(diff);
    };
    updateElapsed();
    const id = setInterval(updateElapsed, 1000);
    return () => clearInterval(id);
  }, [activeSession]);

  useEffect(() => {
    if (!restActive) return;
    const id = setInterval(() => {
      setRestSec((prev) => {
        if (prev <= 1) {
          setRestActive(false);
          playRestBeep();
          onToast("⏱️ Rest done — hit your next set!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restActive, onToast]);

  async function startTemplate(templateId: number) {
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId }),
    });
    if (res.ok) {
      await onRefresh();
      setView("live");
      onToast("🏋️ Workout started!");
    }
  }

  async function updateSet(
    setId: number,
    patch: { weightKg?: number; reps?: number; setType?: SetType; completed?: boolean }
  ) {
    const res = await fetch(`/api/sessions/sets/${setId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = (await res.json()) as { set: { isPr: boolean; completed: boolean } };
      if (patch.completed === true) {
        setRestSec(profile.restTimerSec);
        setRestActive(true);
        onToast(
          data.set.isPr
            ? `🏆 NEW PR! Rest timer started (${profile.restTimerSec}s)`
            : `✓ Set logged · Rest ${profile.restTimerSec}s`
        );
      }
      await onRefresh();
    }
  }

  async function addSet(exerciseId: number, lastWeightKg: number, lastReps: number) {
    if (!activeSession) return;
    const res = await fetch(`/api/sessions/${activeSession.id}/sets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exerciseId,
        weightKg: lastWeightKg,
        reps: lastReps || 10,
      }),
    });
    if (res.ok) {
      await onRefresh();
    }
  }

  async function addExerciseToLiveSession(ex: Exercise) {
    if (!activeSession) return;
    // Single batched request for 3 starter sets
    await fetch(`/api/sessions/${activeSession.id}/sets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId: ex.id, weightKg: 0, reps: 10, count: 3 }),
    });
    setShowAddExToSession(false);
    setExSearch("");
    onToast(`+ Added ${ex.name} to session`);
    await onRefresh();
  }

  async function swapExerciseInSession(toEx: Exercise) {
    if (!activeSession || !swapTargetEx) return;
    const res = await fetch(`/api/sessions/${activeSession.id}/swap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fromExerciseId: swapTargetEx.exerciseId,
        toExerciseId: toEx.id,
      }),
    });
    if (res.ok) {
      setSwapTargetEx(null);
      setExSearch("");
      onToast(`⇄ Swapped to ${toEx.name}`);
      await onRefresh();
    }
  }

  async function openHistoryDetail(sessionId: number) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (res.ok) {
        const data = (await res.json()) as { session: SessionDetailData };
        setHistoryDetail(data.session);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function savePinnedNote(exerciseId: number) {
    const res = await fetch(`/api/exercises/${exerciseId}/note`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinnedNote: noteDraft }),
    });
    if (res.ok) {
      setEditingNoteExId(null);
      onToast("📌 Saved machine/form note");
      await onRefresh();
    }
  }

  async function finishSession() {
    if (!activeSession) return;

    // Build celebration summary snapshot before finishing
    let totalVolKg = 0;
    let doneSets = 0;
    const prs: WorkoutSummary["prs"] = [];
    for (const ex of activeSession.exercises) {
      for (const s of ex.sets) {
        if (s.completed) {
          totalVolKg += s.weightKg * s.reps;
          doneSets++;
          if (s.isPr) {
            prs.push({
              exerciseName: ex.name,
              weightDisplay: kgToDisplay(s.weightKg, profile.unit),
              reps: s.reps,
            });
          }
        }
      }
    }

    const res = await fetch(`/api/sessions/${activeSession.id}/finish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ durationSec: elapsedSec }),
    });
    if (res.ok) {
      setRestActive(false);
      setSummary({
        name: activeSession.name,
        durationSec: elapsedSec,
        totalVolDisplay: Math.round(kgToDisplay(totalVolKg, profile.unit)),
        doneSets,
        prs,
      });
      setView("list");
      await onRefresh();
    }
  }

  async function discardSession() {
    if (!activeSession) return;
    const res = await fetch(`/api/sessions/${activeSession.id}/finish`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRestActive(false);
      setConfirmDiscard(false);
      setView("list");
      onToast("Discarded active session");
      await onRefresh();
    }
  }

  function openCreateTemplate() {
    setEditingTplId(null);
    setTplName("");
    setTplFocus("");
    setTplFolder("Full Body Every Other Day");
    setSelectedExIds([]);
    setShowTplModal(true);
  }

  function openEditTemplate(tpl: WorkoutTemplate) {
    setEditingTplId(tpl.id);
    setTplName(tpl.name);
    setTplFocus(tpl.focus);
    setTplFolder(tpl.folder || "");
    setSelectedExIds(tpl.exercises.map((e) => e.exerciseId));
    setShowTplModal(true);
  }

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplName.trim() || selectedExIds.length === 0) return;

    const url = editingTplId ? `/api/templates/${editingTplId}` : "/api/templates";
    const method = editingTplId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: tplName.trim(),
        focus: tplFocus.trim(),
        folder: tplFolder.trim(),
        exercises: selectedExIds.map((id) => ({
          exerciseId: id,
          defaultSets: 3,
          defaultReps: 10,
        })),
      }),
    });
    if (res.ok) {
      setShowTplModal(false);
      setEditingTplId(null);
      setTplName("");
      setTplFocus("");
      setTplFolder("");
      setSelectedExIds([]);
      onToast(editingTplId ? "✓ Split updated" : "✓ Split template created");
      await onRefresh();
    }
  }

  async function deleteTemplate(tpl: WorkoutTemplate) {
    const res = await fetch(`/api/templates/${tpl.id}`, { method: "DELETE" });
    if (res.ok) {
      onToast(`Deleted ${tpl.name}`);
      await onRefresh();
    }
  }

  async function toggleFavoriteTemplate(tpl: WorkoutTemplate) {
    const res = await fetch(`/api/templates/${tpl.id}/favorite`, {
      method: "POST",
    });
    if (res.ok) {
      onToast(
        tpl.isFavorite
          ? `Removed ${tpl.name} from favorites`
          : `⭐ Starred ${tpl.name} (+25 XP)`
      );
      await onRefresh();
    }
  }

  async function createExercise(e: React.FormEvent) {
    e.preventDefault();
    if (!exName.trim()) return;
    const res = await fetch("/api/exercises", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: exName.trim(),
        muscleGroup: exMuscle,
        equipment: exEquip,
        pinnedNote: exNote.trim(),
      }),
    });
    if (res.ok) {
      setShowExModal(false);
      setExName("");
      setExNote("");
      onToast("✓ Custom exercise added");
      await onRefresh();
    }
  }

  // ==================== LIVE GYM SESSION VIEW ====================
  if (view === "live" && activeSession) {
    let totalVolKg = 0;
    let doneSets = 0;
    activeSession.exercises.forEach((ex) =>
      ex.sets.forEach((s) => {
        if (s.completed) {
          if (s.setType !== "warmup") totalVolKg += s.weightKg * s.reps;
          doneSets++;
        }
      })
    );
    const totalVolDisplay = Math.round(kgToDisplay(totalVolKg, profile.unit));
    const filteredLibrary = exercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(exSearch.toLowerCase()) ||
        ex.muscleGroup.toLowerCase().includes(exSearch.toLowerCase())
    );

    return (
      <div className="space-y-4">
        {/* Session Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setView("list")}
              className="w-9 h-9 rounded-xl bl-card flex items-center justify-center shrink-0"
              aria-label="Back to splits"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-base font-extrabold truncate">{activeSession.name}</div>
              <div className="text-xs bl-muted tabular-nums">
                ⏱ {fmtTime(elapsedSec)} · {totalVolDisplay.toLocaleString()} {profile.unit} · {doneSets} sets
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setPlateCalc({ open: true, weight: profile.unit === "kg" ? 60 : 135 })}
              title="Barbell Plate Calculator"
              aria-label="Barbell Plate Calculator"
              className="w-10 h-10 rounded-xl bl-card flex items-center justify-center text-emerald-400 hover:border-emerald-400/50"
            >
              <Disc className="w-4 h-4" />
            </button>
            <button
              onClick={() => setConfirmDiscard(true)}
              title="Discard session"
              aria-label="Discard session"
              className="w-10 h-10 rounded-xl bl-card flex items-center justify-center bl-muted hover:text-rose-400"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={finishSession}
              className="px-4 h-10 rounded-xl text-xs font-extrabold text-slate-950"
              style={{ background: "var(--bl-accent)" }}
            >
              Finish
            </button>
          </div>
        </div>

        {/* 2-Step Discard Confirmation Banner */}
        {confirmDiscard && (
          <div
            role="alert"
            className="rounded-2xl px-4 py-3 flex items-center justify-between gap-2 bg-rose-500/15 border border-rose-500/30 text-xs"
          >
            <span className="font-bold text-rose-400">Discard this workout session?</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setConfirmDiscard(false)}
                className="px-3 py-1.5 rounded-xl bl-card font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => void discardSession()}
                className="px-3 py-1.5 rounded-xl bg-rose-500 text-white font-extrabold"
              >
                Yes, Discard
              </button>
            </div>
          </div>
        )}

        {/* Live Rest Timer Pill */}
        <div
          className="rounded-2xl px-4 py-3 flex items-center justify-between gap-2"
          style={{
            background: restActive ? "rgba(132,204,22,0.16)" : "var(--bl-surface)",
            border: `1px solid ${restActive ? "rgba(132,204,22,0.45)" : "var(--bl-border)"}`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <Timer className={`w-5 h-5 ${restActive ? "text-lime-400" : "bl-muted"}`} />
            <div>
              <div
                className="text-xs font-bold"
                style={{ color: restActive ? "var(--bl-accent)" : "var(--bl-muted)" }}
              >
                {restActive ? "Resting..." : "Rest Timer Ready"}
              </div>
              <div className="text-base font-extrabold tabular-nums">
                {restActive ? fmtTime(restSec) : `${fmtTime(profile.restTimerSec)} default`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              onClick={() => {
                setRestSec((s) => Math.max(5, s - 15));
                setRestActive(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bl-card-2 font-bold"
            >
              -15s
            </button>
            <button
              onClick={() => {
                setRestSec((s) => (restActive ? s + 15 : profile.restTimerSec + 15));
                setRestActive(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bl-card-2 font-bold"
            >
              +15s
            </button>
            <button
              onClick={() => {
                if (restActive) {
                  setRestActive(false);
                  setRestSec(0);
                } else {
                  setRestSec(profile.restTimerSec);
                  setRestActive(true);
                }
              }}
              className="px-3 py-1.5 rounded-lg font-extrabold text-slate-950"
              style={{ background: "var(--bl-lime)" }}
            >
              {restActive ? "Skip" : "Start"}
            </button>
          </div>
        </div>

        {/* Exercise Cards */}
        <div className="space-y-3.5">
          {activeSession.exercises.map((ex) => {
            const lastSet = ex.sets[ex.sets.length - 1];
            const firstWeightDisplay = kgToDisplay(ex.sets[0]?.weightKg ?? 0, profile.unit);
            const isEditingNote = editingNoteExId === ex.exerciseId;

            return (
              <div key={ex.exerciseId} className="bl-card rounded-2xl p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold">{ex.name}</div>
                    <div className="text-xs bl-muted">{ex.muscleGroup}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setSwapTargetEx({
                          exerciseId: ex.exerciseId,
                          name: ex.name,
                          muscleGroup: ex.muscleGroup,
                        });
                        setExSearch("");
                      }}
                      title="Swap exercise"
                      aria-label={`Swap ${ex.name}`}
                      className="px-2 py-1 rounded-lg bl-card-2 text-xs font-semibold bl-muted hover:text-sky-400 inline-flex items-center gap-1"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                    </button>
                    <button
                      onClick={() =>
                        setPlateCalc({
                          open: true,
                          weight: firstWeightDisplay > 0 ? firstWeightDisplay : profile.unit === "kg" ? 60 : 135,
                        })
                      }
                      title="Calculate Barbell Plates"
                      className="px-2 py-1 rounded-lg bl-card-2 text-xs font-semibold bl-muted hover:text-emerald-400 inline-flex items-center gap-1"
                    >
                      <Disc className="w-3.5 h-3.5 text-emerald-400" /> Plates
                    </button>
                    <button
                      onClick={() => {
                        if (isEditingNote) {
                          setEditingNoteExId(null);
                        } else {
                          setEditingNoteExId(ex.exerciseId);
                          setNoteDraft(ex.pinnedNote);
                        }
                      }}
                      className="px-2 py-1 rounded-lg bl-card-2 text-xs font-semibold bl-muted hover:text-amber-400 inline-flex items-center gap-1"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-amber-400" />
                      {ex.pinnedNote ? "Note" : "+ Note"}
                    </button>
                  </div>
                </div>

                {/* Pinned Machine / Form Cue Note */}
                {isEditingNote ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="e.g., Bench notch 3 · 2s pause at bottom"
                      className="flex-1 rounded-xl px-3 py-1.5 text-xs bl-card-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      onClick={() => void savePinnedNote(ex.exerciseId)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400"
                    >
                      Save
                    </button>
                  </div>
                ) : ex.pinnedNote ? (
                  <div className="rounded-xl px-3 py-2 text-xs flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 text-amber-300">
                    <StickyNote className="w-3.5 h-3.5 shrink-0" />
                    <span>{ex.pinnedNote}</span>
                  </div>
                ) : null}

                {/* Set Table Headers */}
                <div className="grid grid-cols-12 gap-1.5 text-xs bl-muted px-1 font-semibold">
                  <div className="col-span-2">SET</div>
                  <div className="col-span-3">PREV</div>
                  <div className="col-span-3 text-center">{profile.unit.toUpperCase()}</div>
                  <div className="col-span-2 text-center">REPS</div>
                  <div className="col-span-2 text-right">DONE</div>
                </div>

                {/* Sets */}
                <div className="space-y-1.5">
                  {ex.sets.map((s) => {
                    const dispW = kgToDisplay(s.weightKg, profile.unit);
                    const prevText = s.prev
                      ? `${kgToDisplay(s.prev.weightKg, profile.unit)} × ${s.prev.reps}`
                      : "—";

                    return (
                      <div
                        key={s.id}
                        className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl transition-colors"
                        style={{
                          background: s.completed
                            ? "rgba(16,185,129,0.13)"
                            : "var(--bl-surface-2)",
                        }}
                      >
                        <div className="col-span-2 flex items-center gap-1 text-xs font-extrabold pl-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              void updateSet(s.id, { setType: nextSetType(s.setType) })
                            }
                            title="Tap to cycle set tag: Normal → Warmup (W) → Dropset (D) → Failure (F)"
                            aria-label={`Set ${s.setNumber} type ${s.setType}. Tap to change.`}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-black transition-colors ${
                              s.setType === "warmup"
                                ? "bg-amber-500/20 text-amber-400"
                                : s.setType === "dropset"
                                ? "bg-sky-500/20 text-sky-400"
                                : s.setType === "failure"
                                ? "bg-rose-500/20 text-rose-400"
                                : "bl-card"
                            }`}
                          >
                            {s.setType === "warmup"
                              ? "W"
                              : s.setType === "dropset"
                              ? "D"
                              : s.setType === "failure"
                              ? "F"
                              : s.setNumber}
                          </button>
                          {s.isPr && (
                            <span title="Personal Record!">
                              <Trophy className="w-3.5 h-3.5 text-lime-400" />
                            </span>
                          )}
                        </div>
                        <div className="col-span-3 text-xs bl-muted tabular-nums">
                          {prevText}
                        </div>
                        <div className="col-span-3">
                          <input
                            key={`w-${s.id}-${profile.unit}-${s.weightKg}`}
                            type="number"
                            step="0.5"
                            aria-label={`${ex.name} set ${s.setNumber} weight in ${profile.unit}`}
                            defaultValue={dispW}
                            onBlur={(e) => {
                              const nextKg = displayToKg(
                                Number(e.target.value) || 0,
                                profile.unit
                              );
                              if (nextKg !== s.weightKg) {
                                void updateSet(s.id, { weightKg: nextKg });
                              }
                            }}
                            className="w-full text-center rounded-lg py-2 text-sm font-bold bl-card tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            key={`r-${s.id}-${s.reps}`}
                            type="number"
                            aria-label={`${ex.name} set ${s.setNumber} reps`}
                            defaultValue={s.reps}
                            onBlur={(e) => {
                              const nextReps = Math.max(
                                0,
                                Math.round(Number(e.target.value) || 0)
                              );
                              if (nextReps !== s.reps) {
                                void updateSet(s.id, { reps: nextReps });
                              }
                            }}
                            className="w-full text-center rounded-lg py-2 text-sm font-bold bl-card tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div className="col-span-2 flex justify-end">
                          <button
                            onClick={() => void updateSet(s.id, { completed: !s.completed })}
                            className="w-11 h-11 rounded-xl flex items-center justify-center transition-all"
                            style={{
                              background: s.completed ? "var(--bl-accent)" : "var(--bl-surface)",
                              color: s.completed ? "#020617" : "var(--bl-muted)",
                              border: "1px solid var(--bl-border)",
                            }}
                            aria-label={`Mark ${ex.name} set ${s.setNumber} ${s.completed ? "incomplete" : "completed"}`}
                          >
                            <Check className="w-5 h-5 stroke-[3]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() =>
                    void addSet(
                      ex.exerciseId,
                      lastSet?.weightKg ?? 0,
                      lastSet?.reps ?? 10
                    )
                  }
                  className="w-full py-2 rounded-xl text-xs font-bold bl-card-2 bl-muted hover:text-emerald-400"
                >
                  + Add Set
                </button>
              </div>
            );
          })}
        </div>

        {/* + Add Exercise Mid-Workout Button */}
        <button
          onClick={() => setShowAddExToSession(true)}
          className="w-full py-3 rounded-2xl text-xs font-extrabold bl-card border-dashed flex items-center justify-center gap-1.5 text-emerald-400 hover:border-emerald-400/60"
        >
          <Plus className="w-4 h-4" /> Add Exercise to This Workout
        </button>

        {/* Add Exercise Mid-Workout Modal */}
        {showAddExToSession && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
            onClick={() => setShowAddExToSession(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bl-card rounded-3xl p-5 space-y-3.5 max-h-[84dvh] flex flex-col"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-extrabold">Add Exercise Mid-Workout</div>
                <button
                  onClick={() => setShowAddExToSession(false)}
                  className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 bl-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Search exercise or muscle group..."
                  className="w-full rounded-xl pl-9 pr-3 py-2 text-xs bl-card-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
                {filteredLibrary.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => void addExerciseToLiveSession(ex)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bl-card-2 hover:border-emerald-400/50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold">{ex.name}</div>
                      <div className="bl-muted">
                        {ex.muscleGroup} · {ex.equipment}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Swap Exercise Mid-Workout Modal */}
        {swapTargetEx && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
            onClick={() => setSwapTargetEx(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Swap Exercise"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bl-card rounded-3xl p-5 space-y-3.5 max-h-[84dvh] flex flex-col"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-extrabold">Swap {swapTargetEx.name}</div>
                  <div className="text-xs bl-muted">
                    Showing {swapTargetEx.muscleGroup} alternatives first
                  </div>
                </div>
                <button
                  onClick={() => setSwapTargetEx(null)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 bl-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Search replacement exercise..."
                  className="w-full rounded-xl pl-9 pr-3 py-2 text-xs bl-card-2"
                />
              </div>
              <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
                {[...filteredLibrary]
                  .filter((e) => e.id !== swapTargetEx.exerciseId)
                  .sort((a, b) => {
                    const aMatch = a.muscleGroup === swapTargetEx.muscleGroup ? 0 : 1;
                    const bMatch = b.muscleGroup === swapTargetEx.muscleGroup ? 0 : 1;
                    return aMatch - bMatch;
                  })
                  .map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() => void swapExerciseInSession(ex)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl bl-card-2 hover:border-sky-400/50 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold">{ex.name}</div>
                        <div className="bl-muted">
                          {ex.muscleGroup} · {ex.equipment}
                        </div>
                      </div>
                      <ArrowLeftRight className="w-4 h-4 text-sky-400 shrink-0" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

        <PlateCalculatorModal
          open={plateCalc.open}
          initialWeight={plateCalc.weight}
          unit={profile.unit}
          onClose={() => setPlateCalc((p) => ({ ...p, open: false }))}
        />
      </div>
    );
  }

  // ==================== ROUTINES / TEMPLATES LIST VIEW ====================
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Workouts</h2>
          <p className="text-xs bl-muted">Reusable splits, custom exercises &amp; history</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPlateCalc({ open: true, weight: profile.unit === "kg" ? 60 : 135 })}
            className="px-2.5 py-2 rounded-xl text-xs font-bold bl-card text-emerald-400 inline-flex items-center gap-1"
            title="Barbell Plate Calculator"
          >
            <Disc className="w-3.5 h-3.5" /> Plates
          </button>
          <button
            onClick={() => setShowExModal(true)}
            className="px-3 py-2 rounded-xl text-xs font-bold bl-card hover:border-emerald-400/50"
          >
            + Exercise
          </button>
          <button
            onClick={openCreateTemplate}
            className="px-3 py-2 rounded-xl text-xs font-extrabold text-slate-950 inline-flex items-center gap-1"
            style={{ background: "var(--bl-accent)" }}
          >
            <Plus className="w-3.5 h-3.5" /> New Split
          </button>
        </div>
      </div>

      {/* Active Session Resume Banner */}
      {activeSession && (
        <div
          className="rounded-2xl p-4 flex items-center justify-between gap-3"
          style={{
            background: "var(--bl-accent-soft)",
            border: "1px solid rgba(16,185,129,0.35)",
          }}
        >
          <div>
            <div className="text-xs font-bold" style={{ color: "var(--bl-accent)" }}>
              ● Active Gym Session
            </div>
            <div className="text-sm font-extrabold">
              {activeSession.name} · {fmtTime(elapsedSec)}
            </div>
          </div>
          <button
            onClick={() => setView("live")}
            className="px-4 py-2 rounded-xl text-xs font-extrabold text-slate-950"
            style={{ background: "var(--bl-accent)" }}
          >
            Resume
          </button>
        </div>
      )}

      {/* Templates Grouped Inside Collapsible Folders */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider bl-muted px-1">
          My Workout Folders ({templates.filter((t) => t.isFavorite).length} ⭐ Favorites)
        </div>
        {(() => {
          const folderMap = new Map<string, WorkoutTemplate[]>();
          for (const tpl of templates) {
            const key = tpl.folder?.trim() || "General Splits";
            const list = folderMap.get(key) ?? [];
            list.push(tpl);
            folderMap.set(key, list);
          }
          const groups = Array.from(folderMap.entries()).sort((a, b) => {
            const aFav = a[1].some((t) => t.isFavorite) ? 0 : 1;
            const bFav = b[1].some((t) => t.isFavorite) ? 0 : 1;
            return aFav - bFav;
          });

          return groups.map(([folderName, items]) => {
            const isCollapsed = Boolean(collapsedFolders[folderName]);
            const favCount = items.filter((t) => t.isFavorite).length;

            return (
              <div key={folderName} className="bl-card rounded-3xl p-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedFolders((prev) => ({
                      ...prev,
                      [folderName]: !prev[folderName],
                    }))
                  }
                  className="w-full flex items-center justify-between gap-2 px-1 py-1 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: "var(--bl-accent-soft)",
                        color: "var(--bl-accent)",
                      }}
                    >
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black truncate">{folderName}</div>
                      <div className="text-xs bl-muted">
                        {items.length} workout{items.length === 1 ? "" : "s"}
                        {favCount > 0 ? ` · ${favCount} ⭐` : ""}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 bl-muted shrink-0 transition-transform duration-200 ${
                      isCollapsed ? "-rotate-90" : ""
                    }`}
                  />
                </button>

                {!isCollapsed && (
                  <div className="space-y-2 pt-1">
                    {items.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="bl-card-2 bl-card-hover rounded-2xl p-3.5 flex items-center justify-between gap-3"
                        style={{
                          borderColor: tpl.isFavorite
                            ? "rgba(245,158,11,0.45)"
                            : undefined,
                        }}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold truncate">
                              {tpl.name}
                            </span>
                            {tpl.isFavorite && (
                              <span className="text-xs px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 font-bold shrink-0">
                                ⭐ Fav
                              </span>
                            )}
                          </div>
                          {tpl.focus && (
                            <div className="text-xs bl-muted truncate">{tpl.focus}</div>
                          )}
                          <div className="text-xs bl-muted">
                            {tpl.exercises.length} exercises:{" "}
                            {tpl.exercises
                              .slice(0, 3)
                              .map((e) => e.exerciseName)
                              .join(", ")}
                            {tpl.exercises.length > 3 ? "..." : ""}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => void toggleFavoriteTemplate(tpl)}
                            title={
                              tpl.isFavorite
                                ? "Unfavorite split"
                                : "Star as favorite split"
                            }
                            aria-label={
                              tpl.isFavorite
                                ? `Unfavorite ${tpl.name}`
                                : `Favorite ${tpl.name}`
                            }
                            className="w-9 h-9 rounded-xl bl-card flex items-center justify-center hover:text-amber-400 transition-colors"
                            style={{
                              color: tpl.isFavorite ? "#F59E0B" : "var(--bl-muted)",
                            }}
                          >
                            <Star
                              className={`w-4 h-4 ${tpl.isFavorite ? "fill-current" : ""}`}
                            />
                          </button>
                          <button
                            onClick={() => openEditTemplate(tpl)}
                            title="Edit split"
                            aria-label={`Edit ${tpl.name}`}
                            className="w-9 h-9 rounded-xl bl-card flex items-center justify-center bl-muted hover:text-emerald-400"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => void deleteTemplate(tpl)}
                            title="Delete split"
                            aria-label={`Delete ${tpl.name}`}
                            className="w-9 h-9 rounded-xl bl-card flex items-center justify-center bl-muted hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => void startTemplate(tpl.id)}
                            className="px-3.5 h-9 rounded-xl text-xs font-extrabold bl-card inline-flex items-center gap-1 text-lime-400 hover:opacity-90"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" /> Start
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>

      {/* Recent Completed Sessions (Clickable for Full Breakdown!) */}
      {history.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider bl-muted px-1">
            Recent Completed Sessions {loadingDetail ? "· Loading..." : "(Tap to inspect)"}
          </div>
          <div className="space-y-2">
            {history.slice(0, 8).map((h) => (
              <button
                key={h.id}
                onClick={() => void openHistoryDetail(h.id)}
                className="w-full bl-card rounded-2xl px-4 py-3 flex items-center justify-between text-xs text-left hover:border-emerald-400/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Dumbbell className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="font-bold">{h.name}</div>
                    <div className="bl-muted">
                      {h.completedAt
                        ? new Date(h.completedAt).toLocaleDateString(undefined, {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })
                        : ""}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bl-muted">
                  <span className="font-semibold tabular-nums">
                    {Math.max(1, Math.round(h.durationSec / 60))} min
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Completed Workout History Detail Modal */}
      {historyDetail && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
          onClick={() => setHistoryDetail(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${historyDetail.name} details`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[84dvh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-extrabold">{historyDetail.name}</div>
                <div className="text-xs bl-muted">
                  {historyDetail.completedAt
                    ? new Date(historyDetail.completedAt).toLocaleDateString(undefined, {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                      })
                    : ""}
                </div>
              </div>
              <button
                onClick={() => setHistoryDetail(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bl-card-2 flex items-center justify-center bl-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bl-card-2 rounded-2xl p-2.5">
                <div className="text-sm font-extrabold tabular-nums">
                  {Math.max(1, Math.round(historyDetail.durationSec / 60))}m
                </div>
                <div className="text-xs bl-muted">Duration</div>
              </div>
              <div className="bl-card-2 rounded-2xl p-2.5">
                <div className="text-sm font-extrabold tabular-nums">
                  {Math.round(
                    kgToDisplay(historyDetail.totalVolumeKg, profile.unit)
                  ).toLocaleString()}
                </div>
                <div className="text-xs bl-muted">Vol ({profile.unit})</div>
              </div>
              <div className="bl-card-2 rounded-2xl p-2.5">
                <div className="text-sm font-extrabold text-lime-400 tabular-nums">
                  {historyDetail.completedSets}
                  {historyDetail.prCount > 0 ? ` · 🏆${historyDetail.prCount}` : ""}
                </div>
                <div className="text-xs bl-muted">Sets</div>
              </div>
            </div>

            <div className="space-y-2.5">
              {historyDetail.exercises.map((ex) => (
                <div key={ex.exerciseId} className="bl-card-2 rounded-2xl p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold">{ex.name}</span>
                    <span className="bl-muted">{ex.muscleGroup}</span>
                  </div>
                  <div className="space-y-1">
                    {ex.sets
                      .filter((s) => s.completed)
                      .map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between tabular-nums"
                        >
                          <span className="bl-muted">
                            {s.setType === "warmup"
                              ? "Warmup"
                              : s.setType === "dropset"
                              ? "Dropset"
                              : s.setType === "failure"
                              ? "Failure"
                              : `Set ${s.setNumber}`}
                          </span>
                          <span className="font-bold flex items-center gap-1.5">
                            {kgToDisplay(s.weightKg, profile.unit)} {profile.unit} × {s.reps}
                            {s.isPr && <Trophy className="w-3.5 h-3.5 text-lime-400" />}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post-Workout Summary Celebration Modal */}
      {summary && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(5px)" }}
          onClick={() => setSummary(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bl-card rounded-3xl p-6 space-y-5 text-center shadow-2xl"
          >
            <div
              className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-slate-950 shadow-lg"
              style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
            >
              <Sparkles className="w-7 h-7" />
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Workout Complete
              </div>
              <h3 className="text-xl font-black mt-0.5">{summary.name}</h3>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bl-card-2 rounded-2xl p-3">
                <div className="text-base font-extrabold tabular-nums">
                  {Math.max(1, Math.round(summary.durationSec / 60))}m
                </div>
                <div className="text-xs bl-muted">Duration</div>
              </div>
              <div className="bl-card-2 rounded-2xl p-3">
                <div className="text-base font-extrabold tabular-nums">
                  {summary.totalVolDisplay.toLocaleString()}
                </div>
                <div className="text-xs bl-muted">Vol ({profile.unit})</div>
              </div>
              <div className="bl-card-2 rounded-2xl p-3">
                <div className="text-base font-extrabold tabular-nums">{summary.doneSets}</div>
                <div className="text-xs bl-muted">Sets</div>
              </div>
            </div>

            {summary.prs.length > 0 && (
              <div className="rounded-2xl p-3.5 text-left space-y-2 bg-emerald-500/10 border border-emerald-500/25">
                <div className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> {summary.prs.length} New Personal Record
                  {summary.prs.length > 1 ? "s" : ""}!
                </div>
                <div className="space-y-1 text-xs">
                  {summary.prs.map((pr, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="font-semibold truncate">{pr.exerciseName}</span>
                      <span className="font-extrabold tabular-nums">
                        {pr.weightDisplay} {profile.unit} × {pr.reps}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setSummary(null)}
              className="w-full py-3 rounded-2xl text-sm font-extrabold text-slate-950"
              style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
            >
              Awesome!
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Template Modal */}
      {showTplModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
          onClick={() => setShowTplModal(false)}
        >
          <form
            onSubmit={saveTemplate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[84dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">
                {editingTplId ? "Edit Workout Split" : "Create Workout Split"}
              </div>
              <button
                type="button"
                onClick={() => setShowTplModal(false)}
                className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Split Name (e.g., Upper Power)"
              className="w-full rounded-xl px-3 py-2.5 text-xs bl-card-2"
            />
            <input
              type="text"
              value={tplFocus}
              onChange={(e) => setTplFocus(e.target.value)}
              placeholder="Focus (e.g., Chest · Back · Arms)"
              className="w-full rounded-xl px-3 py-2.5 text-xs bl-card-2"
            />
            <div className="space-y-1.5">
              <input
                type="text"
                value={tplFolder}
                onChange={(e) => setTplFolder(e.target.value)}
                placeholder="Folder (e.g., Full Body Every Other Day)"
                className="w-full rounded-xl px-3 py-2.5 text-xs bl-card-2"
              />
              <div className="flex flex-wrap gap-1.5">
                {Array.from(
                  new Set([
                    "Full Body Every Other Day",
                    "Push / Pull / Legs",
                    ...templates.map((t) => t.folder).filter(Boolean),
                  ])
                ).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTplFolder(f)}
                    className="px-2.5 py-1 rounded-lg bl-card-2 text-xs bl-muted hover:text-emerald-400"
                  >
                    📁 {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-bold bl-muted">
                Select Exercises ({selectedExIds.length} selected)
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {exercises.map((ex) => {
                  const active = selectedExIds.includes(ex.id);
                  return (
                    <button
                      type="button"
                      key={ex.id}
                      onClick={() =>
                        setSelectedExIds((prev) =>
                          active ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
                        )
                      }
                      className="w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between"
                      style={{
                        background: active ? "var(--bl-accent-soft)" : "var(--bl-surface-2)",
                        border: `1px solid ${active ? "rgba(16,185,129,0.45)" : "transparent"}`,
                      }}
                    >
                      <span className="font-semibold">{ex.name}</span>
                      <span className="bl-muted">{ex.muscleGroup}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              disabled={selectedExIds.length === 0}
              className="w-full py-2.5 rounded-2xl text-xs font-extrabold text-slate-950 disabled:opacity-50"
              style={{ background: "var(--bl-accent)" }}
            >
              {editingTplId ? "Save Changes" : "Save Split Template"}
            </button>
          </form>
        </div>
      )}

      {/* Create Custom Exercise Modal */}
      {showExModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
          onClick={() => setShowExModal(false)}
        >
          <form
            onSubmit={createExercise}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bl-card rounded-3xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">Add Custom Exercise</div>
              <button
                type="button"
                onClick={() => setShowExModal(false)}
                className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="Exercise name (e.g., Bulgarian Split Squat)"
              className="w-full rounded-xl px-3 py-2.5 text-xs bl-card-2"
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <CustomSelect
                value={exMuscle}
                onChange={setExMuscle}
                options={[
                  "Chest",
                  "Back",
                  "Shoulders",
                  "Biceps",
                  "Triceps",
                  "Quads",
                  "Hamstrings",
                  "Calves",
                  "Core",
                ].map((m) => ({ value: m, label: m }))}
                ariaLabel="Muscle group"
              />
              <CustomSelect
                value={exEquip}
                onChange={setExEquip}
                options={["Barbell", "Dumbbell", "Cable", "Machine", "Bodyweight"].map(
                  (eq) => ({ value: eq, label: eq })
                )}
                ariaLabel="Equipment"
              />
            </div>
            <input
              type="text"
              value={exNote}
              onChange={(e) => setExNote(e.target.value)}
              placeholder="Optional pinned machine/form note"
              className="w-full rounded-xl px-3 py-2.5 text-xs bl-card-2"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-2xl text-xs font-extrabold text-slate-950"
              style={{ background: "var(--bl-accent)" }}
            >
              Add to Exercise Library
            </button>
          </form>
        </div>
      )}

      <PlateCalculatorModal
        open={plateCalc.open}
        initialWeight={plateCalc.weight}
        unit={profile.unit}
        onClose={() => setPlateCalc((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
