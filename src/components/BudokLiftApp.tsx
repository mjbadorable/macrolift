"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Zap,
  Utensils,
  Dumbbell,
  TrendingUp,
  Plus,
  Settings,
  Sun,
  Moon,
  Smartphone,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type {
  ActiveSession,
  DailyMetrics,
  Exercise,
  FoodLog,
  MealSlot,
  Profile,
  ProgressData,
  SavedMeal,
  SessionHistoryItem,
  WorkoutTemplate,
} from "@/lib/types";
import { displayToKg, kgToDisplay } from "@/lib/nutrition";
import { computeTrainerStatus } from "@/lib/pokemon";
import { SplashScreen } from "./SplashScreen";
import { InstallGuideModal, type BeforeInstallPromptEvent } from "./InstallGuideModal";
import { MacroLiftLogo } from "./MacroLiftLogo";
import { AuthGate } from "./AuthGate";
import { TrainerModal } from "./TrainerModal";
import { TodayView } from "./TodayView";
import { FoodView } from "./FoodView";
import { WorkoutsView } from "./WorkoutsView";
import { ProgressView } from "./ProgressView";
import { AiFoodModal, type FoodModalMode } from "./AiFoodModal";
import { QuickActionDrawer } from "./QuickActionDrawer";
import { SettingsModal } from "./SettingsModal";

type NavTab = "today" | "food" | "workouts" | "progress";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BudokLiftApp() {
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [tab, setTab] = useState<NavTab>("today");
  const [date, setDate] = useState<string>(todayIso());
  const [progressDays, setProgressDays] = useState<number>(30);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [favorites, setFavorites] = useState<SavedMeal[]>([]);
  const [metrics, setMetrics] = useState<DailyMetrics>({
    date: todayIso(),
    waterMl: 0,
    bodyweightKg: null,
  });
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [history, setHistory] = useState<SessionHistoryItem[]>([]);
  const [progress, setProgress] = useState<ProgressData | null>(null);

  // Modals & UI feedback
  const [quickOpen, setQuickOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trainerOpen, setTrainerOpen] = useState(false);
  const [aiModal, setAiModal] = useState<{
    open: boolean;
    mode: FoodModalMode;
    slot: MealSlot;
  }>({ open: false, mode: "scale", slot: "Lunch" });
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const refreshFood = useCallback(async () => {
    const res = await fetch(`/api/food?date=${encodeURIComponent(date)}`);
    if (!res.ok) return;
    const foodData = await res.json();
    setLogs(foodData.logs ?? []);
    setFavorites(foodData.favorites ?? []);
    setMetrics(foodData.metrics ?? { date, waterMl: 0, bodyweightKg: null });
  }, [date]);

  const refreshWorkouts = useCallback(async () => {
    const [tplRes, exRes, sessRes] = await Promise.all([
      fetch("/api/templates"),
      fetch("/api/exercises"),
      fetch("/api/sessions"),
    ]);
    const [tplData, exData, sessData] = await Promise.all([
      tplRes.json(),
      exRes.json(),
      sessRes.json(),
    ]);
    setTemplates(tplData.templates ?? []);
    setExercises(exData.exercises ?? []);
    setActiveSession(sessData.activeSession ?? null);
    setHistory(sessData.history ?? []);
  }, []);

  const refreshProgress = useCallback(async () => {
    const res = await fetch(`/api/progress?days=${progressDays}`);
    if (!res.ok) return;
    setProgress(await res.json());
  }, [progressDays]);

  const loadAllData = useCallback(async () => {
    const [profRes, foodRes, tplRes, exRes, sessRes, progRes] = await Promise.all([
      fetch("/api/profile"),
      fetch(`/api/food?date=${encodeURIComponent(date)}`),
      fetch("/api/templates"),
      fetch("/api/exercises"),
      fetch("/api/sessions"),
      fetch(`/api/progress?days=${progressDays}`),
    ]);

    if (profRes.status === 401) {
      setNeedsUnlock(true);
      setShowSplash(false);
      return;
    }

    const [profData, foodData, tplData, exData, sessData, progData] = await Promise.all([
      profRes.json(),
      foodRes.json(),
      tplRes.json(),
      exRes.json(),
      sessRes.json(),
      progRes.json(),
    ]);

    if (profData.profile) {
      setProfile(profData.profile);
      document.documentElement.classList.toggle("bl-light", profData.profile.theme === "light");
    }
    setLogs(foodData.logs ?? []);
    setFavorites(foodData.favorites ?? []);
    setMetrics(foodData.metrics ?? { date, waterMl: 0, bodyweightKg: null });
    setTemplates(tplData.templates ?? []);
    setExercises(exData.exercises ?? []);
    setActiveSession(sessData.activeSession ?? null);
    setHistory(sessData.history ?? []);
    setProgress(progData ?? null);
  }, [date, progressDays]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    try {
      if (localStorage.getItem("macrolift_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
      // Deep-link quick launch support (e.g. /?quick=scale, /?quick=barcode, /?quick=workout)
      const params = new URLSearchParams(window.location.search);
      const quick = params.get("quick");
      if (quick === "scale" || quick === "barcode" || quick === "ai" || quick === "manual") {
        setAiModal({ open: true, mode: quick, slot: "Lunch" });
        window.history.replaceState({}, "", window.location.pathname);
      } else if (quick === "workout") {
        setTab("workouts");
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch {
      // Ignore storage/URL errors
    }
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("macrolift_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleInstallNative() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      showToast("🎉 MacroLift installed on your device!");
      setInstallOpen(false);
    }
    setDeferredPrompt(null);
  }

  // Quick actions (targeted refreshes instead of refetching all 6 endpoints!)
  async function handleAddWater() {
    const res = await fetch("/api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, waterDeltaMl: 250 }),
    });
    if (res.ok) {
      const data = (await res.json()) as { metrics?: DailyMetrics };
      if (data.metrics) setMetrics(data.metrics);
      showToast("💧 +250ml water logged!");
    }
  }

  function openWeightPrompt() {
    const currentDisplay = profile
      ? kgToDisplay(metrics.bodyweightKg ?? profile.weightKg, profile.unit)
      : 74.2;
    setWeightInput(String(currentDisplay));
    setWeightModalOpen(true);
  }

  async function saveWeight(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const val = Number(weightInput);
    if (!val || val <= 0) return;
    const weightKg = displayToKg(val, profile.unit);
    const res = await fetch("/api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, bodyweightKg: weightKg }),
    });
    if (res.ok) {
      const data = (await res.json()) as { metrics?: DailyMetrics };
      if (data.metrics) setMetrics(data.metrics);
      setWeightModalOpen(false);
      showToast(`⚖️ Weight logged: ${val} ${profile.unit}`);
      void refreshProgress();
    }
  }

  async function handleLogFavorite(meal: SavedMeal) {
    const res = await fetch("/api/food", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        slot: "Snacks",
        name: meal.name,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        source: "favorite",
      }),
    });
    if (res.ok) {
      showToast(`✓ Logged ${meal.name}`);
      void Promise.all([refreshFood(), refreshProgress()]);
    }
  }

  async function handleDeleteFood(id: number) {
    const res = await fetch(`/api/food/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Removed food item");
      void Promise.all([refreshFood(), refreshProgress()]);
    }
  }

  async function handleCopyYesterday(slot: MealSlot) {
    const res = await fetch("/api/food/copy-yesterday", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, slot }),
    });
    const data = (await res.json()) as { copiedCount?: number; error?: string };
    if (res.ok) {
      showToast(`✓ Copied ${data.copiedCount} ${slot} item(s) from yesterday`);
      void Promise.all([refreshFood(), refreshProgress()]);
    } else {
      showToast(data.error ?? "Nothing to copy from yesterday");
    }
  }

  async function handleStartOrResumeWorkout(templateId?: number) {
    if (activeSession) {
      setTab("workouts");
      return;
    }
    if (templateId) {
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId }),
      });
      await refreshWorkouts();
    }
    setTab("workouts");
  }

  async function handleQuickThemeToggle() {
    if (!profile) return;
    const nextTheme = profile.theme === "dark" ? "light" : "dark";
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: nextTheme }),
    });
    if (res.ok) {
      const data = (await res.json()) as { profile: Profile };
      setProfile(data.profile);
      document.documentElement.classList.toggle("bl-light", nextTheme === "light");
    }
  }

  if (needsUnlock) {
    return (
      <AuthGate
        name="Marvin"
        onAuthenticated={() => {
          setNeedsUnlock(false);
          setShowSplash(true);
          void loadAllData();
        }}
      />
    );
  }

  const trainer = computeTrainerStatus({
    starterId: profile?.trainerStarter ?? "machop",
    totalMeals: progress?.totalMeals ?? logs.length,
    totalWorkouts: progress?.totalWorkouts ?? history.length,
    totalPrs: progress?.totalPrs ?? 0,
    streakDays: progress?.streakDays ?? 0,
    maxWaterMl: Math.max(progress?.maxWaterMl ?? 0, metrics.waterMl),
    targetWaterMl: profile?.targetWaterMl ?? 3000,
    favoriteWorkouts: templates.filter((t) => t.isFavorite).length,
  });

  const desktopNav: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: "today", label: "Today", icon: <Zap className="w-4 h-4" /> },
    { id: "food", label: "Food Log", icon: <Utensils className="w-4 h-4" /> },
    { id: "workouts", label: "Workouts", icon: <Dumbbell className="w-4 h-4" /> },
    { id: "progress", label: "Progress", icon: <TrendingUp className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row overflow-x-hidden">
      {showSplash && (
        <SplashScreen
          name={profile?.name ?? "Marvin"}
          ready={Boolean(profile)}
          onComplete={() => setShowSplash(false)}
        />
      )}

      {profile && (
        <>
      {/* Desktop Sidebar (Collapsible) */}
      <aside
        className={`hidden md:flex shrink-0 flex-col justify-between p-3 border-r sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? "w-[74px]" : "w-60 p-4"
        }`}
        style={{ backgroundColor: "var(--bl-surface)", borderColor: "var(--bl-border)" }}
      >
        <div className="space-y-5">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? "flex-col gap-3" : "justify-between px-1"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <MacroLiftLogo size="md" />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-extrabold tracking-tight truncate">
                    MacroLift
                  </div>
                  <div className="text-xs bl-muted truncate">{profile.name}&apos;s Log</div>
                </div>
              )}
            </div>
            <button
              onClick={toggleSidebar}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="w-8 h-8 rounded-xl bl-card-2 flex items-center justify-center bl-muted hover:text-emerald-400 shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            onClick={() => setQuickOpen(true)}
            title="Quick Log"
            className={`w-full py-2.5 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1.5 shadow-sm ${
              sidebarCollapsed ? "px-0" : "px-3"
            }`}
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            <Plus className="w-4 h-4 stroke-[3] shrink-0" />
            {!sidebarCollapsed && <span>Quick Log</span>}
          </button>

          <nav aria-label="Primary" className="space-y-1">
            {desktopNav.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`w-full flex items-center rounded-xl text-xs font-bold transition-colors ${
                    sidebarCollapsed ? "justify-center py-2.5 px-0" : "gap-3 px-3 py-2.5"
                  }`}
                  style={{
                    background: active ? "var(--bl-accent-soft)" : "transparent",
                    color: active ? "var(--bl-accent)" : "var(--bl-muted)",
                  }}
                >
                  {item.icon}
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          <button
            onClick={() => setInstallOpen(true)}
            title="Install on Phone"
            className={`w-full flex items-center rounded-xl text-xs font-bold bl-card-2 text-emerald-400 hover:opacity-90 ${
              sidebarCollapsed ? "justify-center py-2.5 px-0" : "gap-2.5 px-3 py-2.5"
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Install on Phone</span>}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            title="Targets & Settings"
            className={`w-full flex items-center rounded-xl text-xs font-bold bl-card-2 bl-muted hover:text-emerald-400 ${
              sidebarCollapsed ? "justify-center py-2.5 px-0" : "gap-2.5 px-3 py-2.5"
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Targets &amp; Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (with Dynamic Island safe-area top inset) */}
        <header
          className="sticky top-0 z-30 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between border-b backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bl-bg) 85%, transparent)",
            borderColor: "var(--bl-border)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <MacroLiftLogo size="sm" className="md:hidden" />
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-tight">
                MacroLift
              </div>
              <div className="text-xs bl-muted">
                {new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTrainerOpen(true)}
              className="px-2.5 h-9 rounded-xl bl-card flex items-center gap-1.5 text-xs font-extrabold hover:border-emerald-400/50 transition-colors"
              aria-label="Open Trainer Profile and Gym Badges"
              title={`${trainer.partnerName} · Lv.${trainer.level}`}
            >
              <span>{trainer.partnerEmoji}</span>
              <span className="tabular-nums" style={{ color: trainer.accent }}>
                Lv.{trainer.level}
              </span>
            </button>
            <button
              onClick={() => setInstallOpen(true)}
              className="px-2.5 h-9 rounded-xl bl-card flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:border-emerald-400/50"
              aria-label="Install on Phone"
              title="Install on Phone (PWA Guide)"
            >
              <Smartphone className="w-4 h-4" />
              <span className="hidden sm:inline">Install App</span>
            </button>
            <button
              onClick={() => void handleQuickThemeToggle()}
              className="w-9 h-9 rounded-xl bl-card flex items-center justify-center bl-muted hover:text-emerald-400"
              aria-label="Toggle theme"
            >
              {profile.theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="w-9 h-9 rounded-xl bl-card flex items-center justify-center bl-muted hover:text-emerald-400"
              aria-label="Targets and Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active View Container with Smooth Entrance Transition */}
        <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-4 pb-28 md:pb-10">
          <div key={tab} className="bl-page-enter">
          {tab === "today" && (
            <TodayView
              date={date}
              onDateChange={setDate}
              profile={profile}
              trainer={trainer}
              logs={logs}
              favorites={favorites}
              metrics={metrics}
              streakDays={progress?.streakDays ?? 0}
              activeSession={activeSession}
              templates={templates}
              onOpenTrainer={() => setTrainerOpen(true)}
              onOpenAiFood={() => setAiModal({ open: true, mode: "ai", slot: "Lunch" })}
              onAddWater={() => void handleAddWater()}
              onLogWeight={openWeightPrompt}
              onOpenFoodTab={() => setTab("food")}
              onQuickLogSuggestion={(s) =>
                void handleLogFavorite({ id: 0, ...s })
              }
              onStartOrResumeWorkout={(tplId) => void handleStartOrResumeWorkout(tplId)}
            />
          )}

          {tab === "food" && (
            <FoodView
              date={date}
              onDateChange={setDate}
              profile={profile}
              logs={logs}
              favorites={favorites}
              onOpenModal={(mode, slot) => setAiModal({ open: true, mode, slot })}
              onLogFavorite={(m) => void handleLogFavorite(m)}
              onDeleteLog={(id) => void handleDeleteFood(id)}
              onCopyYesterday={(slot) => void handleCopyYesterday(slot)}
              onRefresh={async () => {
                await Promise.all([refreshFood(), refreshProgress()]);
              }}
              onToast={showToast}
            />
          )}

          {tab === "workouts" && (
            <WorkoutsView
              profile={profile}
              templates={templates}
              exercises={exercises}
              activeSession={activeSession}
              history={history}
              onRefresh={async () => {
                await Promise.all([refreshWorkouts(), refreshProgress()]);
              }}
              onToast={showToast}
            />
          )}

          {tab === "progress" && (
            <ProgressView
              profile={profile}
              progress={progress}
              days={progressDays}
              onDaysChange={setProgressDays}
            />
          )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav with Pixel-Centered Emerald `+` Quick-Action Button & Safe-Area Inset */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t grid grid-cols-5 items-center"
        style={{ backgroundColor: "var(--bl-surface)", borderColor: "var(--bl-border)" }}
      >
        <button
          onClick={() => setTab("today")}
          aria-current={tab === "today" ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs font-bold"
          style={{ color: tab === "today" ? "var(--bl-accent)" : "var(--bl-muted)" }}
        >
          <Zap className="w-5 h-5" />
          <span>Today</span>
        </button>

        <button
          onClick={() => setTab("food")}
          aria-current={tab === "food" ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs font-bold"
          style={{ color: tab === "food" ? "var(--bl-accent)" : "var(--bl-muted)" }}
        >
          <Utensils className="w-5 h-5" />
          <span>Food</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            onClick={() => setQuickOpen(true)}
            aria-label="Quick Action"
            className="w-12 h-12 -mt-5 rounded-2xl flex items-center justify-center text-slate-950 shadow-xl transition-transform active:scale-95 ring-4"
            style={{
              background: "linear-gradient(135deg, #10B981, #84CC16)",
              // @ts-expect-error CSS ring color variable
              "--tw-ring-color": "var(--bl-bg)",
            }}
          >
            <Plus className="w-6 h-6 stroke-[3]" />
          </button>
        </div>

        <button
          onClick={() => setTab("workouts")}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs font-bold"
          style={{ color: tab === "workouts" ? "var(--bl-accent)" : "var(--bl-muted)" }}
        >
          <Dumbbell className="w-5 h-5" />
          <span>Workouts</span>
        </button>

        <button
          onClick={() => setTab("progress")}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs font-bold"
          style={{ color: tab === "progress" ? "var(--bl-accent)" : "var(--bl-muted)" }}
        >
          <TrendingUp className="w-5 h-5" />
          <span>Progress</span>
        </button>
      </nav>

      {/* Modals */}
      <QuickActionDrawer
        open={quickOpen}
        hasActiveWorkout={Boolean(activeSession)}
        onClose={() => setQuickOpen(false)}
        onScaleSnap={() => setAiModal({ open: true, mode: "scale", slot: "Lunch" })}
        onBarcode={() => setAiModal({ open: true, mode: "barcode", slot: "Snacks" })}
        onAiFood={() => setAiModal({ open: true, mode: "ai", slot: "Lunch" })}
        onManualFood={() => setAiModal({ open: true, mode: "manual", slot: "Snacks" })}
        onAddWater={() => void handleAddWater()}
        onWorkout={() => void handleStartOrResumeWorkout(templates[0]?.id)}
        onLogWeight={openWeightPrompt}
      />

      <AiFoodModal
        open={aiModal.open}
        initialMode={aiModal.mode}
        initialSlot={aiModal.slot}
        date={date}
        onClose={() => setAiModal((prev) => ({ ...prev, open: false }))}
        onLogged={(msg) => {
          showToast(msg);
          void loadAllData();
        }}
      />

      <SettingsModal
        open={settingsOpen}
        profile={profile}
        onClose={() => setSettingsOpen(false)}
        onUpdated={(p, msg) => {
          setProfile(p);
          document.documentElement.classList.toggle("bl-light", p.theme === "light");
          showToast(msg);
          void loadAllData();
        }}
        onOpenInstallGuide={() => setInstallOpen(true)}
        onDataCleared={async (msg) => {
          showToast(msg);
          await loadAllData();
        }}
      />

      <TrainerModal
        open={trainerOpen}
        profile={profile}
        trainer={trainer}
        onClose={() => setTrainerOpen(false)}
        onProfileUpdated={(p, msg) => {
          setProfile(p);
          showToast(msg);
        }}
      />

      <InstallGuideModal
        open={installOpen}
        deferredPrompt={deferredPrompt}
        onInstallNative={handleInstallNative}
        onClose={() => setInstallOpen(false)}
      />

      {/* Quick Bodyweight Modal */}
      {weightModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
          onClick={() => setWeightModalOpen(false)}
        >
          <form
            onSubmit={saveWeight}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bl-card rounded-3xl p-5 space-y-4"
          >
            <div className="text-sm font-extrabold">Log Daily Bodyweight</div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                required
                autoFocus
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="flex-1 rounded-xl px-3 py-2.5 text-base font-extrabold bl-card-2 text-center"
              />
              <span className="text-sm font-bold bl-muted">{profile.unit}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setWeightModalOpen(false)}
                className="py-2 rounded-xl bl-card-2 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2 rounded-xl font-extrabold text-slate-950"
                style={{ background: "var(--bl-accent)" }}
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-extrabold text-slate-950 shadow-2xl whitespace-nowrap"
          style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
        >
          {toast}
        </div>
      )}
        </>
      )}
    </div>
  );
}
