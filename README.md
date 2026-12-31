# MacroLift — Filipino-Friendly Macro Tracker & Gym Companion

> A personal, zero-subscription web app & installable PWA for tracking daily calories/macros (inspired by Bitalyze's Pinoy-first food experience) and logging gym workouts with live sets, rest timers, plate math, and automatic PR detection.

---

## Key Features

### Nutrition & Macro Tracking (Pinoy-First)
- **⚖️ Scale Snap (Weigh & Log):** Open your phone camera directly inside MacroLift to photograph food on a digital kitchen scale—reads the weight in grams via Gemini Vision, identifies the dish, and calculates live `per-100g` macros with quick gram nudges (`-25g / -10g / +10g / +25g / +50g`).
- **✨ AI Meal Quick-Log:** Type natural-language meals (e.g., *"1.5 cups white rice + 180g chicken inasal + atsara"*) or upload a photo with editable portion multipliers (`0.5x / 1x / 1.5x / 2x`) and automatic fallback to a built-in Filipino & staple nutrition estimator when offline/without an API key.
- **🍽️ Meal Slots & 1-Tap Shortcuts:** Organized by **Breakfast, Lunch, Dinner, and Snacks** with **My Meals** 1-tap favorites (plus Manage My Meals), inline meal editing, and **Copy Yesterday** per meal slot.
- **🎯 TDEE & Goal Calculator:** Built-in Mifflin-St Jeor calculator (`Cut / Maintain / Bulk`) with full manual target override, daily water quick-add (`+250ml`), and daily bodyweight logging.

### Gym & Workout Companion
- **🏋️ Reusable Splits & Exercise Library:** Create, edit, and delete workout templates (pre-seeded with Push / Pull / Legs) and add custom exercises by muscle group and equipment.
- **⏱️ Live Gym Mode:** Built for one-handed phone use—shows **previous session's weight & reps**, 1-tap set completion, automatic **Rest Timer** (with chime/vibration and `-15s / +15s / Skip`), `+ Add Exercise` mid-workout, and automatic **🏆 Personal Record (PR)** detection via Epley estimated 1RM.
- **📌 Pinned Machine & Form Notes:** Save persistent setup cues per exercise (e.g., *"Bench notch 3 · 2s negative"*) that stay visible every session.
- **💿 Barbell Plate Calculator:** Visual per-side plate breakdown with instant **KG / LBS** conversion and selectable bar weights (`20/15/10 kg` or `45/35/25 lbs`).
- **🎉 Post-Workout Summary:** Displays session duration, total volume lifted, completed sets, and new PRs upon finishing.

### Analytics, UX & Data Ownership
- **📈 Progress Dashboard:** Rolling **7-day average calories & protein**, bodyweight trend chart, calorie consistency bars, selectable per-exercise **Est. 1RM** progression curve, and a 21-day workout activity heatmap (`7D / 30D / 90D`).
- **🌗 Adaptive Dark & Eye-Friendly Light Themes:** High-contrast obsidian/emerald dark theme + low-glare soft-slate light theme.
- **📱 Installable PWA:** Native-style welcome splash animation, mobile bottom nav with a centered `+` Quick-Action drawer, and an in-app **Install on Phone (iOS & Android)** tutorial.
- **💾 Full Data Export:** One-click **JSON** and **CSV** backup downloads anytime.

---

## System Architecture

```mermaid
flowchart TD
    Client["Mobile PWA & Desktop Browser<br/>Next.js 15 · React 19 Client UI"]
    API["Next.js App Router API Routes<br/>Zod Validation · Security Headers · Rate Limiter"]
    Auth["Auth & Device Unlock<br/>Optional 1-Year HttpOnly Cookie via MACROLIFT_PIN"]
    AI["AI Nutrition Engine<br/>Gemini 3.5 Flash Lite Vision + Local Pinoy Fallback"]
    DB["Drizzle ORM (pg-core)"]
    LocalPG["Local Dev: Embedded PGlite<br/>.data/budoklift-pg"]
    NeonPG["Production: Neon Serverless Postgres<br/>Auto-Initialized via DATABASE_URL"]

    Client -->|"HTTPS JSON"| API
    API --> Auth
    API -->|"Meal Photo or Text"| AI
    API -->|"Parameterized Queries"| DB
    DB -->|"DATABASE_URL unset"| LocalPG
    DB -->|"DATABASE_URL set"| NeonPG
```

### Security & Privacy Highlights
- **Server-Side Validation:** Strict Zod schemas and explicit field allowlists on every API route.
- **SQL Injection Prevention:** 100% parameterized queries via Drizzle ORM.
- **Persistent Rate Limiting:** Postgres-backed sliding-window rate limits on auth and AI endpoints.
- **HTTP Security Headers:** `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Cache-Control: private, no-store` on `/api/*`, and `poweredByHeader: false`.
- **Optional Cloud Lock (`MACROLIFT_PIN`):** Zero-login instant access locally; optional 1-time device unlock (`scrypt` / `timingSafeEqual` + 1-year `HttpOnly`, `Secure`, `SameSite=Lax` cookie) when hosted on a public URL.

---

## Dev Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, Turbopack), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons, Custom Accessible Dropdowns, PWA Manifest |
| **ORM & Database** | Drizzle ORM (`pg-core`), Neon Serverless Postgres (prod), PGlite Embedded Postgres (local dev) |
| **AI Vision & Text** | Google Gemini API (`gemini-3.5-flash-lite`) + Local Pinoy Nutrition Estimator fallback |
| **Validation & Testing** | Zod, Vitest |
| **Hosting & Deployment** | Vercel (Free Tier) + Neon Postgres (Free Tier) |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy environment template and add your Gemini API key
cp .env.example .env.local

# 3. Start local dev server (uses embedded Postgres automatically — no Docker required)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quality Checks
```bash
npm run test       # Run Vitest unit tests
npm run typecheck  # Run TypeScript compiler check
npm run build      # Verify production build
```

---

## Cloud Deployment (Vercel + Neon Postgres)

1. Import this repository in **Vercel**.
2. Add **Neon Serverless Postgres** via **Vercel Storage** (automatically sets `DATABASE_URL`; tables & starter data initialize automatically on first request).
3. Add `GEMINI_API_KEY` (and optional `MACROLIFT_PIN`) in **Settings → Environment Variables**.
4. Redeploy and install on your phone via **Add to Home Screen**.
