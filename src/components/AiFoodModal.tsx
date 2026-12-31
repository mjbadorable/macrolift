"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Sparkles, Camera, PenLine, X, Loader2, Scale, ScanBarcode, Search } from "lucide-react";
import type { MealSlot } from "@/lib/types";
import { SCALE_FOODS_PER_100G, scaleMacrosByGrams, type Per100gFood } from "@/lib/nutrition";
import { CustomSelect } from "./CustomSelect";

export type FoodModalMode = "scale" | "barcode" | "ai" | "manual";

interface AiFoodModalProps {
  open: boolean;
  initialMode: FoodModalMode;
  initialSlot: MealSlot;
  date: string;
  onClose: () => void;
  onLogged: (msg: string) => void;
}

const PINOY_PRESETS = [
  { label: "🍗 Chicken Inasal", prompt: "1.5 cups white rice + 180g chicken inasal + atsara" },
  { label: "🍳 Beef Tapsilog", prompt: "beef tapsilog" },
  { label: "🍲 Pork Sinigang", prompt: "1 bowl pork sinigang + 1 cup white rice" },
  { label: "🍗 Chicken Adobo", prompt: "180g chicken adobo + 1.5 cups white rice" },
];

export function AiFoodModal({
  open,
  initialMode,
  initialSlot,
  date,
  onClose,
  onLogged,
}: AiFoodModalProps) {
  const [mode, setMode] = useState<FoodModalMode>(initialMode);
  const [slot, setSlot] = useState<MealSlot>(initialSlot);
  const [prompt, setPrompt] = useState("1.5 cups white rice + 180g chicken inasal + atsara");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<"image/jpeg" | "image/png" | "image/webp" | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [estimating, setEstimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engineNote, setEngineNote] = useState<string | null>(null);

  // Barcode state
  const [barcodeInput, setBarcodeInput] = useState("");
  const [lookingUpBarcode, setLookingUpBarcode] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [barcodeFound, setBarcodeFound] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);

  // Scale Snap & Barcode shared grams + per-100g state
  const [scaleGrams, setScaleGrams] = useState<number>(150);
  const [scaleBaseLabel, setScaleBaseLabel] = useState<string>("Cooked White Rice");
  const [per100g, setPer100g] = useState<{
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>({ calories: 130, protein: 2.7, carbs: 28, fat: 0.3 });

  // Editable macro fields
  const [name, setName] = useState("");
  const [calories, setCalories] = useState(0);
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [baseMacros, setBaseMacros] = useState<{ cal: number; p: number; c: number; f: number } | null>(null);
  const [portion, setPortion] = useState(1);
  const [saveToFavorites, setSaveToFavorites] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = useCallback(() => {
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setMode(initialMode);
    setSlot(initialSlot);
    setError(null);
    setEngineNote(null);
    setBarcodeFound(false);
    if (initialMode === "scale") {
      const def = SCALE_FOODS_PER_100G[0];
      applyScaleSelection(def, 150);
    }
  }, [open, initialMode, initialSlot, stopCamera]);

  useEffect(() => {
    if (mode !== "barcode") stopCamera();
  }, [mode, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  if (!open) return null;

  function applyScaleSelection(food: Per100gFood, grams: number) {
    const p100 = {
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
    };
    setScaleBaseLabel(food.label);
    setPer100g(p100);
    setScaleGrams(grams);
    const scaled = scaleMacrosByGrams(p100, grams);
    setName(`${food.label} (${grams}g)`);
    setCalories(scaled.calories);
    setProtein(scaled.protein);
    setCarbs(scaled.carbs);
    setFat(scaled.fat);
  }

  function updateScaleGrams(nextGrams: number) {
    const safe = Math.max(0, Math.round(nextGrams));
    setScaleGrams(safe);
    const scaled = scaleMacrosByGrams(per100g, safe);
    setName(`${scaleBaseLabel} (${safe}g)`);
    setCalories(scaled.calories);
    setProtein(scaled.protein);
    setCarbs(scaled.carbs);
    setFat(scaled.fat);
  }

  async function lookupBarcode(rawCode: string) {
    const clean = rawCode.replace(/\D/g, "");
    if (clean.length < 8 || clean.length > 14) {
      setError("Enter an 8 to 14 digit barcode number.");
      return;
    }
    setError(null);
    setLookingUpBarcode(true);
    try {
      const res = await fetch(`/api/food/barcode?code=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as {
        error?: string;
        product?: {
          barcode: string;
          name: string;
          servingGrams: number;
          per100g: { calories: number; protein: number; carbs: number; fat: number };
        };
      };
      if (!res.ok || !data.product) {
        setError(data.error ?? "Barcode not found.");
        setBarcodeFound(false);
        return;
      }
      const p = data.product;
      setBarcodeFound(true);
      setScaleBaseLabel(p.name);
      setPer100g(p.per100g);
      setScaleGrams(p.servingGrams);
      const scaled = scaleMacrosByGrams(p.per100g, p.servingGrams);
      setName(`${p.name} (${p.servingGrams}g)`);
      setCalories(scaled.calories);
      setProtein(scaled.protein);
      setCarbs(scaled.carbs);
      setFat(scaled.fat);
      setEngineNote(
        `Matched barcode ${p.barcode} via Open Food Facts — adjust grams below to match your portion.`
      );
    } catch {
      setError("Network error while looking up barcode.");
    } finally {
      setLookingUpBarcode(false);
    }
  }

  async function startLiveBarcodeCamera() {
    setError(null);
    type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
      detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
    };
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;

    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setError(
        "Live barcode camera isn't supported in this browser (e.g., iPhone Safari). Type the barcode digits below or tap 'Snap Nutrition Label'!"
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream after video element renders
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        void videoRef.current.play();

        const detector = new Detector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
        });

        const scanLoop = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              const hit = codes.find((c) => c.rawValue && /^\d{8,14}$/.test(c.rawValue));
              if (hit?.rawValue) {
                setBarcodeInput(hit.rawValue);
                stopCamera();
                void lookupBarcode(hit.rawValue);
                return;
              }
            }
          } catch {
            // Keep scanning
          }
          scanRafRef.current = requestAnimationFrame(() => void scanLoop());
        };
        scanRafRef.current = requestAnimationFrame(() => void scanLoop());
      }, 100);
    } catch {
      setError("Camera permission denied. Type the barcode digits below instead.");
      stopCamera();
    }
  }

  async function runEstimate(opts?: {
    overrideMode?: "meal" | "scale";
    overridePrompt?: string;
    overrideBase64?: string;
    overrideMime?: "image/jpeg" | "image/png" | "image/webp";
  }) {
    setError(null);
    setEstimating(true);
    try {
      const apiMode = opts?.overrideMode ?? (mode === "scale" ? "scale" : "meal");
      const res = await fetch("/api/food/ai-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: apiMode,
          prompt: opts?.overridePrompt ?? (apiMode === "scale" ? scaleBaseLabel : prompt),
          imageBase64: opts?.overrideBase64 ?? imageBase64 ?? undefined,
          imageMimeType: opts?.overrideMime ?? imageMime ?? undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        estimate?: {
          name: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          detectedGrams?: number;
          per100g?: { calories: number; protein: number; carbs: number; fat: number };
          confidenceNote: string;
        };
      };
      if (!res.ok || !data.estimate) {
        setError(data.error ?? "Failed to estimate meal");
        return;
      }
      const est = data.estimate;
      setName(est.name);
      setCalories(est.calories);
      setProtein(est.protein);
      setCarbs(est.carbs);
      setFat(est.fat);
      setBaseMacros({ cal: est.calories, p: est.protein, c: est.carbs, f: est.fat });
      setPortion(1);
      setEngineNote(est.confidenceNote);

      if (apiMode === "scale" && est.detectedGrams) {
        setScaleGrams(est.detectedGrams);
        const cleanLabel = est.name.replace(/\s*\(\d+\s*g\)\s*$/i, "").trim() || est.name;
        setScaleBaseLabel(cleanLabel);
        if (est.per100g) {
          setPer100g(est.per100g);
        }
      }
    } catch {
      setError("Network error while estimating.");
    } finally {
      setEstimating(false);
    }
  }

  function applyPortion(mult: number) {
    setPortion(mult);
    if (!baseMacros) return;
    setCalories(Math.round(baseMacros.cal * mult));
    setProtein(Math.round(baseMacros.p * mult));
    setCarbs(Math.round(baseMacros.c * mult));
    setFat(Math.round(baseMacros.f * mult));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Photo must be under 3MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.split(",")[1] ?? "";
      const mime = file.type as "image/jpeg" | "image/png" | "image/webp";
      setImageBase64(base64);
      setImageMime(mime);
      setPreviewUrl(result);
      if (mode === "scale") {
        void runEstimate({
          overrideMode: "scale",
          overrideBase64: base64,
          overrideMime: mime,
        });
      } else if (mode === "barcode") {
        void runEstimate({
          overrideMode: "meal",
          overridePrompt:
            "Read the Nutrition Facts label in this photo for 1 serving and return exact name, calories, protein, carbs, and fat.",
          overrideBase64: base64,
          overrideMime: mime,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Enter a meal name or scan an item first.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          slot,
          name: name.trim(),
          calories: Math.round(Number(calories) || 0),
          protein: Math.round(Number(protein) || 0),
          carbs: Math.round(Number(carbs) || 0),
          fat: Math.round(Number(fat) || 0),
          source: mode === "manual" ? "manual" : "ai",
          saveToFavorites,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to log meal");
        return;
      }
      onLogged(`Logged ${name.trim()} (${calories} kcal)`);
      onClose();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
            >
              {mode === "scale" ? (
                <Scale className="w-4 h-4" />
              ) : mode === "barcode" ? (
                <ScanBarcode className="w-4 h-4" />
              ) : mode === "ai" ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <PenLine className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="text-sm font-extrabold">
                {mode === "scale"
                  ? "Scale Snap (Weigh & Log)"
                  : mode === "barcode"
                  ? "Barcode & Label Scan"
                  : mode === "ai"
                  ? "AI Food Quick-Log"
                  : "Manual Macro Entry"}
              </div>
              <div className="text-xs bl-muted">
                {mode === "scale"
                  ? "Snap food on your scale → auto grams & macros"
                  : mode === "barcode"
                  ? "Open Food Facts lookup + label scanner"
                  : "Pinoy & fitness food aware"}
              </div>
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

        {/* 4-Way Mode Switcher */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bl-card-2 text-xs">
          {(
            [
              { id: "scale", label: "⚖️ Scale" },
              { id: "barcode", label: "📷 Code" },
              { id: "ai", label: "✨ AI" },
              { id: "manual", label: "✍️ Manual" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setError(null);
                if (t.id === "scale" && !name) {
                  applyScaleSelection(SCALE_FOODS_PER_100G[0], scaleGrams);
                }
              }}
              className={`py-1.5 rounded-lg font-bold transition-colors ${
                mode === t.id ? "text-slate-950" : "bl-muted"
              }`}
              style={{ background: mode === t.id ? "var(--bl-accent)" : "transparent" }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Shared Hidden Camera Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* ==================== MODE 1: SCALE SNAP ==================== */}
        {mode === "scale" && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={estimating}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-2 shadow-sm hover:opacity-95"
              style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
            >
              {estimating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Reading scale &amp; food...
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  {previewUrl ? "Retake Scale Photo" : "Snap Photo of Food on Scale"}
                </>
              )}
            </button>

            {previewUrl && (
              <div className="relative rounded-2xl overflow-hidden border border-white/10 max-h-36">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Food on scale" className="w-full h-36 object-cover" />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-semibold bl-muted">Quick Scale Food (per 100g)</div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {SCALE_FOODS_PER_100G.map((food) => {
                  const active = scaleBaseLabel === food.label;
                  return (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => applyScaleSelection(food, scaleGrams)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        active ? "text-slate-950" : "bl-card-2 bl-muted hover:text-emerald-400"
                      }`}
                      style={{ background: active ? "var(--bl-accent)" : undefined }}
                    >
                      {food.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bl-card-2 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold bl-muted">Weight on Scale</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={scaleGrams}
                    onChange={(e) => updateScaleGrams(Number(e.target.value) || 0)}
                    className="w-24 text-center rounded-xl py-1.5 text-sm font-extrabold bl-card tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-extrabold bl-muted">grams</span>
                </div>
              </div>
              <div className="flex gap-1.5 text-xs">
                {[-25, -10, 10, 25, 50].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => updateScaleGrams(scaleGrams + delta)}
                    className="flex-1 py-1 rounded-lg bl-card font-bold hover:text-emerald-400 tabular-nums"
                  >
                    {delta > 0 ? `+${delta}g` : `${delta}g`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODE 2: BARCODE & LABEL ==================== */}
        {mode === "barcode" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  cameraActive ? stopCamera() : void startLiveBarcodeCamera()
                }
                className="py-2.5 px-3 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1.5"
                style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
              >
                <ScanBarcode className="w-4 h-4" />
                {cameraActive ? "Stop Camera" : "Scan Barcode"}
              </button>
              <button
                type="button"
                disabled={estimating}
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 px-3 rounded-2xl text-xs font-bold bl-card-2 flex items-center justify-center gap-1.5 hover:border-emerald-400/50"
              >
                {estimating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                )}
                Snap Label
              </button>
            </div>

            {cameraActive && (
              <div className="relative rounded-2xl overflow-hidden border border-emerald-400/40 bg-black">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-44 object-cover"
                />
                <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-0.5 bg-emerald-400/80 shadow-[0_0_8px_#10B981]" />
                <div className="absolute bottom-2 inset-x-0 text-center text-xs font-bold text-white drop-shadow">
                  Point at package barcode...
                </div>
              </div>
            )}

            {/* Manual Barcode Entry */}
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void lookupBarcode(barcodeInput);
                  }
                }}
                placeholder="Type barcode (e.g., 4800016644801)"
                className="flex-1 rounded-xl px-3 py-2 text-xs bl-card-2 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                disabled={lookingUpBarcode}
                onClick={() => void lookupBarcode(barcodeInput)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-950 flex items-center gap-1"
                style={{ background: "var(--bl-accent)" }}
              >
                {lookingUpBarcode ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                Find
              </button>
            </div>

            {barcodeFound && (
              <div className="bl-card-2 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold bl-muted">Portion Weight</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      value={scaleGrams}
                      onChange={(e) => updateScaleGrams(Number(e.target.value) || 0)}
                      className="w-24 text-center rounded-xl py-1.5 text-sm font-extrabold bl-card tabular-nums"
                    />
                    <span className="text-xs font-extrabold bl-muted">grams</span>
                  </div>
                </div>
                <div className="flex gap-1.5 text-xs">
                  {[-25, -10, 10, 25, 50].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => updateScaleGrams(scaleGrams + delta)}
                      className="flex-1 py-1 rounded-lg bl-card font-bold hover:text-emerald-400 tabular-nums"
                    >
                      {delta > 0 ? `+${delta}g` : `${delta}g`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 3: AI MEAL ==================== */}
        {mode === "ai" && (
          <div className="space-y-3">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='e.g., "1.5 cups rice + 180g chicken adobo + 1 egg"'
              className="w-full rounded-2xl p-3 text-xs bl-card-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div className="flex flex-wrap gap-1.5">
              {PINOY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPrompt(p.prompt);
                    void runEstimate({ overrideMode: "meal", overridePrompt: p.prompt });
                  }}
                  className="px-2.5 py-1 rounded-lg bl-card-2 text-xs bl-muted hover:text-emerald-400"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl bl-card-2 text-xs font-semibold flex items-center gap-1.5 bl-muted hover:text-emerald-400"
              >
                <Camera className="w-3.5 h-3.5" />
                {previewUrl ? "Change Photo" : "Add Photo"}
              </button>
              <button
                type="button"
                disabled={estimating}
                onClick={() => void runEstimate({ overrideMode: "meal" })}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-950 flex items-center justify-center gap-1.5"
                style={{ background: "var(--bl-accent)" }}
              >
                {estimating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Estimating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Estimate Macros
                  </>
                )}
              </button>
            </div>

            {previewUrl && (
              <div className="relative rounded-2xl overflow-hidden border border-white/10 max-h-36">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Meal preview" className="w-full h-36 object-cover" />
              </div>
            )}
          </div>
        )}

        {engineNote && (
          <div
            className="rounded-xl px-3 py-2 text-xs"
            style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
          >
            {engineNote}
          </div>
        )}

        {/* Editable Confirmation Form */}
        <form onSubmit={handleSave} className="space-y-3 pt-1 border-t" style={{ borderColor: "var(--bl-border)" }}>
          {baseMacros && mode === "ai" && (
            <div className="flex items-center justify-between text-xs">
              <span className="bl-muted font-medium">Portion Multiplier</span>
              <div className="flex gap-1">
                {[0.5, 1, 1.5, 2].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => applyPortion(m)}
                    className={`px-2 py-0.5 rounded-lg font-bold ${
                      portion === m ? "text-slate-950" : "bl-card-2 bl-muted"
                    }`}
                    style={{ background: portion === m ? "var(--bl-accent)" : undefined }}
                  >
                    {m}x
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold bl-muted">Meal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Chicken Adobo + 1.5c Rice"
              className="w-full rounded-xl px-3 py-2 text-xs bl-card-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div className="space-y-1">
              <label className="text-xs bl-muted block text-center">kcal</label>
              <input
                type="number"
                min={0}
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className="w-full text-center rounded-xl py-2 text-xs font-bold bl-card-2"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-emerald-400 block text-center">Protein</label>
              <input
                type="number"
                min={0}
                value={protein}
                onChange={(e) => setProtein(Number(e.target.value))}
                className="w-full text-center rounded-xl py-2 text-xs font-bold bl-card-2"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-sky-400 block text-center">Carbs</label>
              <input
                type="number"
                min={0}
                value={carbs}
                onChange={(e) => setCarbs(Number(e.target.value))}
                className="w-full text-center rounded-xl py-2 text-xs font-bold bl-card-2"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-amber-400 block text-center">Fat</label>
              <input
                type="number"
                min={0}
                value={fat}
                onChange={(e) => setFat(Number(e.target.value))}
                className="w-full text-center rounded-xl py-2 text-xs font-bold bl-card-2"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <CustomSelect
              value={slot}
              onChange={(v) => setSlot(v as MealSlot)}
              options={[
                { value: "Breakfast", label: "Breakfast" },
                { value: "Lunch", label: "Lunch" },
                { value: "Dinner", label: "Dinner" },
                { value: "Snacks", label: "Snacks" },
              ]}
              className="w-36"
              ariaLabel="Meal slot"
            />

            <label className="flex items-center gap-1.5 bl-muted cursor-pointer">
              <input
                type="checkbox"
                checked={saveToFavorites}
                onChange={(e) => setSaveToFavorites(e.target.checked)}
                className="accent-emerald-500"
              />
              Save to My Meals
            </label>
          </div>

          {error && (
            <div className="rounded-xl px-3 py-2 text-xs bg-rose-500/15 text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-2xl font-bold text-sm text-slate-950 shadow-lg hover:opacity-95 disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            {saving ? "Saving..." : `Log to ${slot}`}
          </button>
        </form>
      </div>
    </div>
  );
}
