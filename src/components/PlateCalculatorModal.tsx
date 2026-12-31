"use client";

import { useState, useEffect } from "react";
import { X, Disc } from "lucide-react";
import { calculateBarbellPlates } from "@/lib/nutrition";
import type { WeightUnit } from "@/lib/types";
import { NumericInput } from "./NumericInput";

interface PlateCalculatorModalProps {
  open: boolean;
  initialWeight: number;
  unit: WeightUnit;
  onClose: () => void;
}

const PLATE_COLORS: Record<number, { bg: string; fg: string; h: string }> = {
  45: { bg: "#DC2626", fg: "#FFFFFF", h: "h-16" },
  35: { bg: "#2563EB", fg: "#FFFFFF", h: "h-14" },
  25: { bg: "#DC2626", fg: "#FFFFFF", h: "h-16" },
  20: { bg: "#2563EB", fg: "#FFFFFF", h: "h-14" },
  15: { bg: "#EAB308", fg: "#0F172A", h: "h-12" },
  10: { bg: "#10B981", fg: "#020617", h: "h-11" },
  5: { bg: "#F8FAFC", fg: "#0F172A", h: "h-9" },
  2.5: { bg: "#CBD5E1", fg: "#0F172A", h: "h-8" },
  1.25: { bg: "#475569", fg: "#FFFFFF", h: "h-7" },
};

export function PlateCalculatorModal({
  open,
  initialWeight,
  unit,
  onClose,
}: PlateCalculatorModalProps) {
  const [activeUnit, setActiveUnit] = useState<WeightUnit>(unit);
  const [target, setTarget] = useState<number>(initialWeight || (unit === "kg" ? 60 : 135));
  const [barWeight, setBarWeight] = useState<number>(unit === "kg" ? 20 : 45);

  useEffect(() => {
    if (open) {
      setActiveUnit(unit);
      setTarget(initialWeight > 0 ? initialWeight : unit === "kg" ? 60 : 135);
      setBarWeight(unit === "kg" ? 20 : 45);
    }
  }, [open, initialWeight, unit]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function switchUnit(nextUnit: WeightUnit) {
    if (nextUnit === activeUnit) return;
    const converted =
      nextUnit === "lbs"
        ? Math.round((target * 2.20462) / 2.5) * 2.5
        : Math.round((target / 2.20462) / 1.25) * 1.25;
    setActiveUnit(nextUnit);
    setTarget(Math.max(nextUnit === "kg" ? 10 : 25, converted));
    setBarWeight(nextUnit === "kg" ? 20 : 45);
  }

  const result = calculateBarbellPlates(target, activeUnit, barWeight);
  const flatPlates: number[] = [];
  for (const item of result.perSide) {
    for (let i = 0; i < item.count; i++) flatPlates.push(item.plate);
  }

  const barChoices = activeUnit === "kg" ? [20, 15, 10] : [45, 35, 25];
  const stepBtns = activeUnit === "kg" ? [-5, -2.5, 2.5, 5, 10] : [-10, -5, 5, 10, 25];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Barbell Plate Calculator"
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
            >
              <Disc className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Barbell Plate Calculator</div>
              <div className="text-xs bl-muted">Plates to load per side</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bl-card-2 flex items-center justify-center bl-muted"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Target Weight Input + KG/LBS Switcher + Quick Step Buttons */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <NumericInput
              value={target}
              allowDecimal
              max={1000}
              onChange={setTarget}
              ariaLabel={`Target barbell weight in ${activeUnit}`}
              className="flex-1 rounded-2xl px-4 py-2.5 text-lg font-extrabold text-center bl-card-2 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="inline-flex rounded-2xl p-1 bl-card-2 text-xs shrink-0">
              {(["kg", "lbs"] as WeightUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => switchUnit(u)}
                  className={`px-3 py-2 rounded-xl font-extrabold uppercase transition-colors ${
                    activeUnit === u ? "text-slate-950" : "bl-muted"
                  }`}
                  style={{ background: activeUnit === u ? "var(--bl-accent)" : "transparent" }}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 text-xs">
            {stepBtns.map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => setTarget((t) => Math.max(barWeight, Math.round((t + delta) * 100) / 100))}
                className="flex-1 py-1.5 rounded-xl bl-card-2 font-bold hover:text-emerald-400 tabular-nums"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>
        </div>

        {/* Bar Weight Selector */}
        <div className="flex items-center justify-between text-xs">
          <span className="bl-muted font-semibold">Barbell Weight</span>
          <div className="flex gap-1.5">
            {barChoices.map((bw) => (
              <button
                key={bw}
                type="button"
                onClick={() => setBarWeight(bw)}
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  barWeight === bw ? "text-slate-950" : "bl-card-2 bl-muted"
                }`}
                style={{ background: barWeight === bw ? "var(--bl-accent)" : undefined }}
              >
                {bw} {activeUnit}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Barbell Sleeve Preview (One Side) */}
        <div className="bl-card-2 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider bl-muted text-center">
            Each Side of Bar
          </div>

          <div className="flex items-center justify-center min-h-[72px]">
            {/* Bar collar */}
            <div className="w-8 h-2.5 rounded-l bg-slate-500/60" />
            <div className="w-2 h-6 rounded-sm bg-slate-400/80 mr-1" />

            {flatPlates.length === 0 ? (
              <div className="px-3 py-1 text-xs bl-muted italic">Empty bar only</div>
            ) : (
              <div className="flex items-center gap-1">
                {flatPlates.map((p, idx) => {
                  const style = PLATE_COLORS[p] ?? { bg: "#10B981", fg: "#020617", h: "h-10" };
                  return (
                    <div
                      key={`${p}-${idx}`}
                      className={`min-w-[28px] px-1 ${style.h} rounded-md flex items-center justify-center text-xs font-black shadow-sm`}
                      style={{
                        backgroundColor: style.bg,
                        color: style.fg,
                      }}
                      title={`${p} ${activeUnit}`}
                    >
                      {p}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bar sleeve end */}
            <div className="w-8 h-2.5 rounded-r bg-slate-500/60 ml-1" />
          </div>

          {/* Text Breakdown */}
          <div className="text-center space-y-1">
            {result.perSide.length > 0 ? (
              <div className="text-xs font-bold">
                Per side:{" "}
                <span className="text-emerald-400">
                  {result.perSide.map((p) => `${p.count}×${p.plate}`).join(" + ")} {activeUnit}
                </span>
              </div>
            ) : (
              <div className="text-xs font-semibold bl-muted">
                No plates needed ({barWeight} {activeUnit} bar)
              </div>
            )}
            <div className="text-xs bl-muted tabular-nums">
              Loaded Total: <strong>{result.achievableTotal} {activeUnit}</strong>
              {result.remainder > 0 && (
                <span className="text-amber-400 ml-1.5">
                  ({result.remainder} {activeUnit} below target)
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-2xl text-xs font-extrabold text-slate-950"
          style={{ background: "var(--bl-accent)" }}
        >
          Back to Set
        </button>
      </div>
    </div>
  );
}
