"use client";

import { Sparkles, Droplets, Dumbbell, Scale, PenLine, X, ScanBarcode } from "lucide-react";

interface QuickActionDrawerProps {
  open: boolean;
  hasActiveWorkout: boolean;
  onClose: () => void;
  onScaleSnap: () => void;
  onBarcode: () => void;
  onAiFood: () => void;
  onManualFood: () => void;
  onAddWater: () => void;
  onWorkout: () => void;
  onLogWeight: () => void;
}

export function QuickActionDrawer({
  open,
  hasActiveWorkout,
  onClose,
  onScaleSnap,
  onBarcode,
  onAiFood,
  onManualFood,
  onAddWater,
  onWorkout,
  onLogWeight,
}: QuickActionDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.68)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-extrabold">Quick Action</div>
            <div className="text-xs bl-muted">Log anything in one tap</div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted hover:opacity-80"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => {
              onClose();
              onScaleSnap();
            }}
            className="col-span-2 p-3.5 rounded-2xl text-left flex items-center gap-3 text-slate-950 font-bold"
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            <div className="w-10 h-10 rounded-xl bg-slate-950/15 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Scale Snap (Weigh &amp; Log)</div>
              <div className="text-xs opacity-80">Snap food on scale → auto grams &amp; macros</div>
            </div>
          </button>

          <button
            onClick={() => {
              onClose();
              onBarcode();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-lime-400/50 transition-colors"
          >
            <ScanBarcode className="w-5 h-5 text-lime-400" />
            <div className="text-xs font-bold">Barcode Scan</div>
            <div className="text-xs bl-muted">Open Food Facts</div>
          </button>

          <button
            onClick={() => {
              onClose();
              onAiFood();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-emerald-400/50 transition-colors"
          >
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <div className="text-xs font-bold">AI Meal Scan</div>
            <div className="text-xs bl-muted">Photo or text meal</div>
          </button>

          <button
            onClick={() => {
              onClose();
              onWorkout();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-lime-400/50 transition-colors"
          >
            <Dumbbell className="w-5 h-5 text-lime-400" />
            <div className="text-xs font-bold">
              {hasActiveWorkout ? "Resume Workout" : "Start Workout"}
            </div>
            <div className="text-xs bl-muted">Live sets &amp; timer</div>
          </button>

          <button
            onClick={() => {
              onClose();
              onAddWater();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-sky-400/50 transition-colors"
          >
            <Droplets className="w-5 h-5 text-sky-400" />
            <div className="text-xs font-bold">+250ml Water</div>
            <div className="text-xs bl-muted">Quick hydration</div>
          </button>

          <button
            onClick={() => {
              onClose();
              onManualFood();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-emerald-400/50 transition-colors"
          >
            <PenLine className="w-5 h-5 text-emerald-400" />
            <div className="text-xs font-bold">Manual Macros</div>
            <div className="text-xs bl-muted">Direct kcal / P / C / F</div>
          </button>

          <button
            onClick={() => {
              onClose();
              onLogWeight();
            }}
            className="p-3.5 rounded-2xl bl-card-2 text-left space-y-1.5 hover:border-amber-400/50 transition-colors"
          >
            <Scale className="w-5 h-5 text-amber-400" />
            <div className="text-xs font-bold">Log Bodyweight</div>
            <div className="text-xs bl-muted">Update daily check-in</div>
          </button>
        </div>
      </div>
    </div>
  );
}
