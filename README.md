<div align="center">

<img src="public/logo.jpg" alt="MacroLift Logo" width="76" height="76" />

# MacroLift — Filipino-Friendly Macro Tracker & Gym Companion

**Weigh your ulam, hit your macros, and track every lift—without paying monthly subscriptions.**  
A private, zero-subscription nutrition & strength-training PWA synced across phone and desktop.

[![Live App](https://img.shields.io/badge/Live_App-macrolift--ochre.vercel.app-0B0F14?style=for-the-badge&logo=vercel&logoColor=white)](https://macrolift-ochre.vercel.app/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Neon Postgres](https://img.shields.io/badge/Neon-Serverless_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=0B0F14)](https://neon.tech/)
[![Gemini AI](https://img.shields.io/badge/Gemini-3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com/)
[![Vitest](https://img.shields.io/badge/Vitest-15%2F15_Passing-10B981?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

</div>

---

## Visual Highlights

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/01-today-hub.png" alt="MacroLift Today Hub Dashboard" />
      <br />
      <strong>1. Unified Today Hub</strong><br />
      <sub>Bitalyze-inspired calorie ring, Protein/Carbs/Fat bars, water &amp; weight quick check-ins, streak, and 1-tap workout launch.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/02-scale-snap.png" alt="MacroLift Food Log and Scale Snap" />
      <br />
      <strong>2. Food Log &amp; AI Scale Snap</strong><br />
      <sub>Snap food on your digital kitchen scale for auto grams &amp; macros via Gemini Vision, plus Pinoy quick-scale foods and Copy Yesterday.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/03-live-gym-mode.png" alt="MacroLift Live Gym Mode and Rest Timer" />
      <br />
      <strong>3. Live Gym Mode &amp; Pinned Form Notes</strong><br />
      <sub>Auto rest timer, pinned machine setup cues, previous-session weight hints, 1-tap set completion, PR badges, and plate calculator.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/04-progress-analytics.png" alt="MacroLift Progress Charts and 7-Day Averages" />
      <br />
      <strong>4. Progress &amp; Rolling 7-Day Averages</strong><br />
      <sub>7-day calorie &amp; protein averages, bodyweight trend, calorie consistency bars, Est. 1RM strength curves, and 21-day activity calendar.</sub>
    </td>
  </tr>
</table>

---

## Why MacroLift?

Most fitness apps split nutrition and gym tracking across two separate subscriptions (e.g., Bitalyze/MyFitnessPal + Hevy/Strong) and make logging Filipino home-cooked meals tedious. **MacroLift** runs at **₱0/month forever** on Vercel + Neon + Google AI Studio free tiers while unifying everything you need in one fast PWA:

- **⚖️ Scale Snap & Barcode Scanning:** Snap food directly on your digital kitchen scale for auto grams & macros via Gemini Vision, scan packaged barcodes via the free **Open Food Facts API** (with live camera + Nutrition Label fallback), and nudge grams live (`-25g / -10g / +10g / +25g / +50g`).
- **🍲 Pinoy Meal Prep / Recipe Builder:** Combine weighed batch ingredients, divide by servings (`÷ 4`), and save exact per-serving macros straight to **My Meals** in 1 tap.
- **✨ Zero-Friction Daily Food Log:** Organized by **Breakfast, Lunch, Dinner, and Snacks** with **Day Switcher** (`‹ Yesterday | Today ›`), **"Hit Remaining Protein"** 1-tap suggestions, **My Meals** favorites, inline meal editing, and **Copy Yesterday** per meal slot.
- **🏋️ One-Handed Live Gym Mode:** Reusable workout splits (Create / Edit / Delete), custom exercise library, inline **previous-session weight & reps**, **Pinned Machine & Form Notes**, **`W / D / F`** set tags (Warmup / Dropset / Failure), **`⇄` 1-Tap Exercise Swap** mid-workout, `+ Add Exercise`, auto **Rest Timer** (with chime/vibrate), automatic **🏆 PR** badges (Epley Est. 1RM), **2-step Discard confirmation**, **Clickable Workout History Details**, and a **Post-Workout Summary** card.
- **💿 Visual Barbell Plate Calculator:** Instant per-side plate breakdown with live **KG / LBS** conversion and selectable bar weights (`20/15/10 kg` or `45/35/25 lbs`).
- **📈 Progress & Weekly Check-In Recap:** Tracks weekly protein hit rate, workouts completed, weight delta, rolling 7-day average calories & protein, bodyweight trend, calorie consistency bars, selectable per-exercise **Est. 1RM** curves, 21-day activity heatmap (`7D / 30D / 90D`), and formula-safe **JSON / CSV** backup.
- **⚡ Pokémon Trainer Profile, Evolutions & 8 Gym Badges:** Pick your starter partner (*Machop, Charmander, Bulbasaur, Squirtle, Pichu, or Riolu*), earn XP from every meal, workout, PR, streak day, and starred split, evolve your partner at Lv.5 and Lv.10, and unlock 8 themed Gym Badges (*Boulder, Cascade, Thunder, Rainbow, Volcano, Marsh, Glacier, Champion*).
- **⭐ Favorite Workouts & Safe Data Reset:** Star your go-to workout splits to pin them to the top and feature them on Today Hub, plus a 2-step **Clear Logs / Fresh Start** option in Settings.
- **🌗 Adaptive Dark & Eye-Friendly Light Themes + Micro-Animations:** Obsidian charcoal dark mode + WCAG AA soft-slate light mode, smooth page transitions, shimmer XP bars, collapsible desktop sidebar, custom dropdowns, clean numeric inputs, and `/?quick=scale` deep-link shortcut support.

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["Clients (Zero Subscription)"]
    PWA["Phone PWA & Desktop Web<br/>Next.js 15 + Tailwind v4"]
    Camera["Scale Snap Camera<br/>Direct Photo Capture"]
  end

  subgraph Edge["Vercel Edge & App Router"]
    Routes["17 Typed API Routes<br/>Zod Validation · Strict CSP · XFO DENY"]
    Guard["Optional Cloud Lock<br/>1-Year HttpOnly Cookie (MACROLIFT_PIN)"]
  end

  subgraph AI["AI Nutrition Engine (Server-Only)"]
    Gemini["Gemini 3.5 Flash Lite Vision<br/>x-goog-api-key Header · 15s Timeout"]
    Fallback["Local Pinoy & Staple DB<br/>Per-100g Scale Math"]
  end

  subgraph Data["Drizzle ORM (pg-core)"]
    Neon["Production: Neon Postgres (sin1)<br/>11 Auto-Initialized Relational Tables"]
    PGlite["Local Dev: Embedded PGlite<br/>Zero Docker (.data/budoklift-pg)"]
  end

  PWA --> Routes
  Camera --> PWA
  Routes --> Guard
  Guard -->|Meal or Scale Photo| Gemini
  Gemini -.->|Offline / Quota Fallback| Fallback
  Guard -->|Parameterized SQL| Neon
  Guard -.->|Local Dev Mode| PGlite
```

---

## Tech Stack

| Layer | Technology | Role |
|---|---|---|
| **Framework** | Next.js 15.5 (App Router, Turbopack) + React 19 | Mobile-first PWA shell, 17 server API routes, native App Router icons (`/icon.jpg`, `/apple-icon.jpg`), `/manifest.json` |
| **Language & Styling** | TypeScript 5 + Tailwind CSS v4 + Lucide Icons | Obsidian Dark & Eye-Friendly Soft-Slate Light themes, `CustomSelect` popovers, `tabular-nums` alignment |
| **ORM & Database** | Drizzle ORM (`pg-core`) + Neon Serverless Postgres | 11 relational tables with auto-initialization & starter seeding on Neon (prod) and embedded PGlite (local dev) |
| **AI Vision & Nutrition** | Google Gemini 3.5 Flash Lite + Local Pinoy Estimator | Kitchen scale LCD gram reader, Pinoy dish macro estimator, and live `per-100g` gram scaling |
| **Validation & Testing** | Zod + Vitest | 10/10 unit & security-guardrail tests covering TDEE, Epley 1RM, plate math, gram scaling, `scrypt` hashing, and secret-leak checks |
| **Hosting** | Vercel (Free Tier) + Neon (Free Tier) | Global edge delivery, strict CSP, `X-Frame-Options: DENY`, `nosniff`, and `private, no-store` API caching |

---

## Domain Invariants & Security Guarantees

| Guarantee | Implementation |
|---|---|
| **Zero Client Secret Exposure** | `GEMINI_API_KEY`, `DATABASE_URL`, and `MACROLIFT_PIN` exist server-side only; `security.test.ts` fails CI if any secret touches `NEXT_PUBLIC_` or `.gitignore` drops `.env.local`. |
| **Header-Only API Key Transport** | `GEMINI_API_KEY` is sent via the `x-goog-api-key` HTTP header (never in URL `?key=` query strings) with a 15s timeout and strict Zod validation on AI output. |
| **Persistent Rate & Quota Caps** | Postgres-backed sliding-window rate limits (`30/hour` per user + `120/day` global AI cap; `10/15min` login cap) protect free-tier quotas. |
| **Parameterized SQL Only** | 100% Drizzle ORM parameterized queries with strict Zod input validation and explicit field allowlists (zero mass assignment). |
| **Optional 1-Year Cloud Device Lock** | Zero-login instant access locally; setting `MACROLIFT_PIN` on Vercel enables constant-time `timingSafeEqual` unlock stored in a 1-year `HttpOnly`, `Secure`, `SameSite=Lax` cookie. |
| **Accurate Fitness Math** | Mifflin-St Jeor TDEE (`Cut / Maintain / Bulk`), Epley Est. 1RM automatic PR detection, exact per-side barbell plate breakdown (`kg` & `lbs`), and `per-100g` scale math. |

---

## Phone PWA Setup (₱0 Forever)

1. **Android (Chrome):** Open [macrolift-ochre.vercel.app](https://macrolift-ochre.vercel.app/) → tap **Install App** in the top bar (or Chrome menu **`⋮` → Add to Home screen / Install app**).
2. **iPhone (Safari):** Open [macrolift-ochre.vercel.app](https://macrolift-ochre.vercel.app/) in **Safari** → tap **Share** → **Add to Home Screen** → **Add**.
3. Launches fullscreen with the **MacroLift** splash animation, bottom quick-action **`+`** bar, and direct camera access for **Scale Snap**.

---

## Local Development & Deployment

```powershell
# 1. Install dependencies
npm install

# 2. (Optional) Configure local environment (see .env.example)
# GEMINI_API_KEY=your_google_ai_studio_key
# DATABASE_URL=postgresql://...   (leave unset to use local embedded PGlite)

# 3. Run verification gates
npm run test
npm run typecheck
npm run build

# 4. Start local dev server
npm run dev
```

Deploy on **Vercel** by importing this repository, attaching **Neon Serverless Postgres** under **Storage**, and setting `GEMINI_API_KEY` (plus optional `MACROLIFT_PIN`) in **Settings → Environment Variables**.
