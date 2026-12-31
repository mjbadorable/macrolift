# MacroLift — Project AGENTS.md

## Overview
Personal Filipino-friendly macro tracker and gym companion built for Marvin (`c:\Users\Marvin\Projects\gym-app`).
Follows **Workflow A** and `Brain/Workflows/Security-Baseline.md`.

## Stack
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS v4, PWA)
- **Database:** Drizzle ORM (`pg-core`)
  - Local dev: Embedded Postgres via `@electric-sql/pglite` persisted in `.data/budoklift-pg/` (zero Docker required)
  - Cloud / Vercel: Set `DATABASE_URL` to a Neon Postgres connection string (zero schema changes required)
- **AI Meal Scanning:** Server-side Gemini 2.5 Flash (`GEMINI_API_KEY`) with local Pinoy & staple nutrition estimator fallback when unset.
- **Auth & Security:** Single-user passcode hashed with `scrypt` + `timingSafeEqual`, DB-backed `HttpOnly` `SameSite=Lax` session cookies, persistent DB-backed rate limiting, Zod validation on every API route.

## Commands
- `npm.cmd run dev` — Start local dev server (`http://localhost:3000`)
- `npm.cmd run test` — Run Vitest unit tests
- `npm.cmd run typecheck` — Run TypeScript type check
- `npm.cmd run build` — Production build check
