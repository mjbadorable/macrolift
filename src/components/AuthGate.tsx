"use client";

import { useState } from "react";
import { Lock, ArrowRight } from "lucide-react";
import { MacroLiftLogo } from "./MacroLiftLogo";

interface AuthGateProps {
  name: string;
  onAuthenticated: () => void;
}

export function AuthGate({ name, onAuthenticated }: AuthGateProps) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Incorrect PIN");
        return;
      }
      onAuthenticated();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm bl-card rounded-3xl p-6 space-y-6 shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-3">
          <MacroLiftLogo size="lg" />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">MacroLift</h1>
            <p className="text-xs bl-muted mt-1">
              Hi {name}! Enter your cloud PIN once — this device stays unlocked for 1 year.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold bl-muted flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" /> Device Unlock PIN
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="••••••"
              autoFocus
              required
              minLength={4}
              className="w-full rounded-2xl px-4 py-3 text-sm bl-card-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <div className="rounded-xl px-3 py-2 text-xs font-medium bg-rose-500/15 text-rose-400 border border-rose-500/30">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl font-bold text-sm text-slate-950 flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #10B981, #84CC16)" }}
          >
            <span>{loading ? "Unlocking..." : "Unlock This Device"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs bl-muted">
          Saved in a 1-year HttpOnly cookie · Rate-limited
        </p>
      </div>
    </div>
  );
}
