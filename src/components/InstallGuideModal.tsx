"use client";

import { useState } from "react";
import { Smartphone, X, Share, MoreVertical, PlusSquare, CheckCircle2, Download } from "lucide-react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallGuideModalProps {
  open: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstallNative: () => Promise<void>;
  onClose: () => void;
}

export function InstallGuideModal({
  open,
  deferredPrompt,
  onInstallNative,
  onClose,
}: InstallGuideModalProps) {
  const [platform, setPlatform] = useState<"android" | "ios">("android");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bl-card rounded-3xl p-5 space-y-4 max-h-[86dvh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--bl-accent-soft)", color: "var(--bl-accent)" }}
            >
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Install MacroLift on Phone</div>
              <div className="text-xs bl-muted">Use it fullscreen like a native app</div>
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

        {/* One-tap native install when browser supports it (Android Chrome / Desktop Edge/Chrome) */}
        {deferredPrompt && (
          <button
            onClick={() => void onInstallNative()}
            className="w-full py-3 px-4 rounded-2xl text-xs font-extrabold text-slate-950 flex items-center justify-center gap-2 shadow-lg"
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            <Download className="w-4 h-4" /> Install MacroLift App Now
          </button>
        )}

        {/* Platform Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bl-card-2 text-xs">
          <button
            type="button"
            onClick={() => setPlatform("android")}
            className={`py-2 rounded-lg font-bold transition-colors ${
              platform === "android" ? "text-slate-950" : "bl-muted"
            }`}
            style={{ background: platform === "android" ? "var(--bl-accent)" : "transparent" }}
          >
            🤖 Android (Chrome)
          </button>
          <button
            type="button"
            onClick={() => setPlatform("ios")}
            className={`py-2 rounded-lg font-bold transition-colors ${
              platform === "ios" ? "text-slate-950" : "bl-muted"
            }`}
            style={{ background: platform === "ios" ? "var(--bl-accent)" : "transparent" }}
          >
            🍎 iPhone (Safari)
          </button>
        </div>

        {platform === "android" ? (
          <ol className="space-y-2.5 text-xs">
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                1
              </span>
              <div>
                <div className="font-bold">Open MacroLift in Google Chrome</div>
                <div className="bl-muted mt-0.5">
                  Visit your MacroLift URL (local Wi-Fi URL or your live Vercel URL once deployed).
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                2
              </span>
              <div>
                <div className="font-bold flex items-center gap-1">
                  Tap the <MoreVertical className="w-3.5 h-3.5 inline text-emerald-400" /> menu in the top-right
                </div>
                <div className="bl-muted mt-0.5">
                  Or tap the &ldquo;Install app&rdquo; banner if Chrome shows it at the bottom.
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                3
              </span>
              <div>
                <div className="font-bold flex items-center gap-1">
                  Tap <PlusSquare className="w-3.5 h-3.5 inline text-emerald-400" /> &ldquo;Add to Home screen&rdquo; or &ldquo;Install app&rdquo;
                </div>
                <div className="bl-muted mt-0.5">
                  Confirm by tapping <strong>Install</strong>.
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-lime-400">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold">Launch from your Home Screen</div>
                <div className="bl-muted mt-0.5">
                  MacroLift opens fullscreen with no browser bar—just like a paid gym app!
                </div>
              </div>
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 text-xs">
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                1
              </span>
              <div>
                <div className="font-bold">Open MacroLift in Safari</div>
                <div className="bl-muted mt-0.5">
                  Apple requires Safari (not Chrome/in-app browsers) to install home screen web apps.
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                2
              </span>
              <div>
                <div className="font-bold flex items-center gap-1">
                  Tap the Share icon <Share className="w-3.5 h-3.5 inline text-sky-400" /> at the bottom
                </div>
                <div className="bl-muted mt-0.5">
                  The square icon with an upward arrow in Safari&apos;s bottom toolbar.
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-emerald-400">
                3
              </span>
              <div>
                <div className="font-bold flex items-center gap-1">
                  Scroll down &amp; tap <PlusSquare className="w-3.5 h-3.5 inline text-emerald-400" /> &ldquo;Add to Home Screen&rdquo;
                </div>
                <div className="bl-muted mt-0.5">
                  Keep the name <strong>MacroLift</strong> and tap <strong>Add</strong> in the top-right.
                </div>
              </div>
            </li>
            <li className="bl-card-2 rounded-2xl p-3 flex items-start gap-3">
              <span className="w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 text-slate-950 bg-lime-400">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold">Open from your iPhone Home Screen</div>
                <div className="bl-muted mt-0.5">
                  Opens with the MacroLift splash screen in full standalone mode!
                </div>
              </div>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-2xl text-xs font-bold bl-card-2 hover:opacity-90"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
