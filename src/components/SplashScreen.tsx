"use client";

import { useEffect, useState } from "react";
import { MacroLiftLogo } from "./MacroLiftLogo";

interface SplashScreenProps {
  name?: string;
  ready: boolean;
  onComplete: () => void;
}

export function SplashScreen({ name = "Marvin", ready, onComplete }: SplashScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const minTimer = setTimeout(() => {
      setMinElapsed(true);
    }, 1250);
    return () => clearTimeout(minTimer);
  }, []);

  useEffect(() => {
    if (minElapsed && ready && !exiting) {
      setExiting(true);
    }
  }, [minElapsed, ready, exiting]);

  useEffect(() => {
    if (!exiting) return;
    const doneTimer = setTimeout(() => {
      onComplete();
    }, 350);
    return () => clearTimeout(doneTimer);
  }, [exiting, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 transition-all duration-400 ${
        exiting ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
      }`}
      style={{ backgroundColor: "var(--bl-bg)" }}
    >
      {/* Subtle emerald ambient glow */}
      <div
        className="absolute w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(circle, #10B981 0%, transparent 70%)" }}
      />

      <div className="relative flex flex-col items-center text-center space-y-5">
        <MacroLiftLogo
          size="lg"
          className="bl-logo-pop shadow-2xl ring-1 ring-emerald-400/30"
        />

        <div className="space-y-1.5 bl-fade-up">
          <h1 className="text-2xl font-black tracking-tight">MacroLift</h1>
          <p className="text-xs font-medium bl-muted">
            Welcome back, <span className="text-emerald-400 font-bold">{name}</span> · Let&apos;s hit your targets
          </p>
        </div>

        {/* Sleek animated loading bar */}
        <div className="w-44 h-1.5 rounded-full overflow-hidden bg-slate-500/20">
          <div
            className="h-full rounded-full bl-splash-bar"
            style={{ background: "linear-gradient(90deg, #10B981, #84CC16)" }}
          />
        </div>
      </div>
    </div>
  );
}
