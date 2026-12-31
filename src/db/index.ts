import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import path from "node:path";
import fs from "node:fs";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";
import { seedInitialData, ensureCustomProgram } from "./seed";

type DrizzleDB = PgliteDatabase<typeof schema>;

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS user_profile (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT 'Marvin',
    trainer_starter TEXT NOT NULL DEFAULT 'machop',
    passcode_hash TEXT,
    unit TEXT NOT NULL DEFAULT 'kg',
    theme TEXT NOT NULL DEFAULT 'dark',
    goal_mode TEXT NOT NULL DEFAULT 'cut',
    age INTEGER NOT NULL DEFAULT 25,
    sex TEXT NOT NULL DEFAULT 'male',
    height_cm INTEGER NOT NULL DEFAULT 172,
    weight_kg DOUBLE PRECISION NOT NULL DEFAULT 74.2,
    activity_level TEXT NOT NULL DEFAULT 'moderate',
    target_calories INTEGER NOT NULL DEFAULT 2200,
    target_protein INTEGER NOT NULL DEFAULT 165,
    target_carbs INTEGER NOT NULL DEFAULT 220,
    target_fat INTEGER NOT NULL DEFAULT 65,
    target_water_ml INTEGER NOT NULL DEFAULT 3000,
    rest_timer_sec INTEGER NOT NULL DEFAULT 90,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    window_start TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS food_logs (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein INTEGER NOT NULL,
    carbs INTEGER NOT NULL,
    fat INTEGER NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS saved_meals (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein INTEGER NOT NULL,
    carbs INTEGER NOT NULL,
    fat INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS daily_metrics (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    water_ml INTEGER NOT NULL DEFAULT 0,
    bodyweight_kg DOUBLE PRECISION,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS daily_metrics_user_date_idx ON daily_metrics(user_id, date)`,
  `CREATE TABLE IF NOT EXISTS exercises (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    muscle_group TEXT NOT NULL,
    equipment TEXT NOT NULL DEFAULT 'Barbell',
    pinned_note TEXT NOT NULL DEFAULT '',
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS workout_templates (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    focus TEXT NOT NULL DEFAULT '',
    folder TEXT NOT NULL DEFAULT '',
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS template_exercises (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL DEFAULT 0,
    default_sets INTEGER NOT NULL DEFAULT 3,
    default_reps INTEGER NOT NULL DEFAULT 10
  )`,
  `CREATE TABLE IF NOT EXISTS workout_sessions (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    template_id INTEGER REFERENCES workout_templates(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS workout_sets (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    set_number INTEGER NOT NULL,
    weight_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
    reps INTEGER NOT NULL DEFAULT 0,
    set_type TEXT NOT NULL DEFAULT 'normal',
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    is_pr BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS food_logs_user_date_idx ON food_logs(user_id, date)`,
  `CREATE INDEX IF NOT EXISTS workout_sessions_user_completed_idx ON workout_sessions(user_id, completed_at)`,
  `CREATE INDEX IF NOT EXISTS workout_sets_session_idx ON workout_sets(session_id)`,
  `CREATE INDEX IF NOT EXISTS workout_sets_exercise_idx ON workout_sets(exercise_id)`,
];

const globalForDb = globalThis as unknown as {
  __budokliftDb?: DrizzleDB;
  __budokliftPglite?: PGlite;
  __budokliftReady?: Promise<DrizzleDB>;
};

export async function getDb(): Promise<DrizzleDB> {
  if (globalForDb.__budokliftReady) {
    return globalForDb.__budokliftReady;
  }

  globalForDb.__budokliftReady = (async () => {
    const dbUrl = process.env.DATABASE_URL;
    if (dbUrl && process.env.NODE_ENV !== "test") {
      const sql = neon(dbUrl);
      // Fast 1-query check: only run full DDL + seed if this is a brand-new Neon DB
      const check = (await sql(
        `SELECT to_regclass('public.user_profile') AS tbl`
      )) as Array<{ tbl: string | null }>;

      const db = drizzleNeon(sql, { schema }) as unknown as DrizzleDB;
      if (!check[0]?.tbl) {
        for (const stmt of INIT_STATEMENTS) {
          await sql(stmt);
        }
        await seedInitialData(db);
      } else {
        // Idempotent lightweight migrations + deduplication + unique guards
        await sql(`ALTER TABLE workout_sets ADD COLUMN IF NOT EXISTS set_type TEXT NOT NULL DEFAULT 'normal'`);
        await sql(`ALTER TABLE user_profile ADD COLUMN IF NOT EXISTS trainer_starter TEXT NOT NULL DEFAULT 'machop'`);
        await sql(`ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE`);
        await sql(`ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS folder TEXT NOT NULL DEFAULT ''`);
        await sql(`DELETE FROM workout_templates WHERE id NOT IN (SELECT MIN(id) FROM workout_templates GROUP BY user_id, name)`);
        await sql(`DELETE FROM exercises WHERE id NOT IN (SELECT MIN(id) FROM exercises GROUP BY user_id, name)`);
        await sql(`CREATE UNIQUE INDEX IF NOT EXISTS workout_templates_user_name_idx ON workout_templates(user_id, name)`);
        await sql(`CREATE UNIQUE INDEX IF NOT EXISTS exercises_user_name_idx ON exercises(user_id, name)`);
        await sql(`UPDATE workout_templates SET folder = 'Full Body Every Other Day' WHERE folder = '' AND name IN ('Day A — Monday', 'Day B — Wednesday', 'Day C — Friday')`);
        await sql(`UPDATE workout_templates SET folder = 'Upper / Lower (4-Day)' WHERE folder = '' AND name IN ('Upper A — Monday', 'Lower A — Tuesday', 'Upper B — Thursday', 'Lower B — Friday')`);
        await sql(`UPDATE workout_templates SET folder = 'Push / Pull / Legs' WHERE folder = '' AND name IN ('Push Day A', 'Pull Day B', 'Leg Day')`);
        await ensureCustomProgram(db);
      }
      globalForDb.__budokliftDb = db;
      return db;
    }

    // Local embedded Postgres via PGlite (zero Docker, 100% Neon Postgres compatible)
    let client: PGlite;
    if (process.env.NODE_ENV === "test") {
      client = new PGlite();
    } else {
      const dataDir = path.join(process.cwd(), ".data", "budoklift-pg");
      fs.mkdirSync(dataDir, { recursive: true });
      client = new PGlite(dataDir);
    }

    await client.exec(INIT_STATEMENTS.join(";\n"));
    await client.exec(`ALTER TABLE workout_sets ADD COLUMN IF NOT EXISTS set_type TEXT NOT NULL DEFAULT 'normal'`);
    await client.exec(`ALTER TABLE user_profile ADD COLUMN IF NOT EXISTS trainer_starter TEXT NOT NULL DEFAULT 'machop'`);
    await client.exec(`ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE`);
    await client.exec(`ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS folder TEXT NOT NULL DEFAULT ''`);
    await client.exec(`CREATE UNIQUE INDEX IF NOT EXISTS workout_templates_user_name_idx ON workout_templates(user_id, name)`);
    await client.exec(`CREATE UNIQUE INDEX IF NOT EXISTS exercises_user_name_idx ON exercises(user_id, name)`);
    await client.exec(`UPDATE workout_templates SET folder = 'Full Body Every Other Day' WHERE folder = '' AND name IN ('Day A — Monday', 'Day B — Wednesday', 'Day C — Friday')`);
    await client.exec(`UPDATE workout_templates SET folder = 'Upper / Lower (4-Day)' WHERE folder = '' AND name IN ('Upper A — Monday', 'Lower A — Tuesday', 'Upper B — Thursday', 'Lower B — Friday')`);
    await client.exec(`UPDATE workout_templates SET folder = 'Push / Pull / Legs' WHERE folder = '' AND name IN ('Push Day A', 'Pull Day B', 'Leg Day')`);
    const db = drizzlePglite(client, { schema });
    globalForDb.__budokliftPglite = client;
    globalForDb.__budokliftDb = db;

    await seedInitialData(db);
    await ensureCustomProgram(db);
    return db;
  })();

  return globalForDb.__budokliftReady;
}

export const DEFAULT_USER_ID = "marvin";
