import {
  pgTable,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  serial,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const userProfile = pgTable("user_profile", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default("Marvin"),
  trainerStarter: text("trainer_starter").notNull().default("machop"),
  passcodeHash: text("passcode_hash"),
  unit: text("unit").notNull().default("kg"), // 'kg' | 'lbs'
  theme: text("theme").notNull().default("dark"), // 'dark' | 'light'
  goalMode: text("goal_mode").notNull().default("cut"), // 'cut' | 'maintain' | 'bulk'
  age: integer("age").notNull().default(25),
  sex: text("sex").notNull().default("male"), // 'male' | 'female'
  heightCm: integer("height_cm").notNull().default(172),
  weightKg: doublePrecision("weight_kg").notNull().default(74.2),
  activityLevel: text("activity_level").notNull().default("moderate"), // sedentary | light | moderate | active
  targetCalories: integer("target_calories").notNull().default(2200),
  targetProtein: integer("target_protein").notNull().default(165),
  targetCarbs: integer("target_carbs").notNull().default(220),
  targetFat: integer("target_fat").notNull().default(65),
  targetWaterMl: integer("target_water_ml").notNull().default(3000),
  restTimerSec: integer("rest_timer_sec").notNull().default(90),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start").notNull(),
});

export const foodLogs = pgTable("food_logs", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  slot: text("slot").notNull(), // Breakfast | Lunch | Dinner | Snacks
  name: text("name").notNull(),
  calories: integer("calories").notNull(),
  protein: integer("protein").notNull(),
  carbs: integer("carbs").notNull(),
  fat: integer("fat").notNull(),
  source: text("source").notNull().default("manual"), // ai | favorite | manual | copy
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedMeals = pgTable("saved_meals", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  calories: integer("calories").notNull(),
  protein: integer("protein").notNull(),
  carbs: integer("carbs").notNull(),
  fat: integer("fat").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const dailyMetrics = pgTable(
  "daily_metrics",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfile.id, { onDelete: "cascade" }),
    date: text("date").notNull(), // YYYY-MM-DD
    waterMl: integer("water_ml").notNull().default(0),
    bodyweightKg: doublePrecision("bodyweight_kg"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("daily_metrics_user_date_idx").on(table.userId, table.date)]
);

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  equipment: text("equipment").notNull().default("Barbell"),
  pinnedNote: text("pinned_note").notNull().default(""),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workoutTemplates = pgTable("workout_templates", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  focus: text("focus").notNull().default(""),
  folder: text("folder").notNull().default(""),
  isFavorite: boolean("is_favorite").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const templateExercises = pgTable("template_exercises", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id")
    .notNull()
    .references(() => workoutTemplates.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id")
    .notNull()
    .references(() => exercises.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull().default(0),
  defaultSets: integer("default_sets").notNull().default(3),
  defaultReps: integer("default_reps").notNull().default(10),
});

export const workoutSessions = pgTable("workout_sessions", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userProfile.id, { onDelete: "cascade" }),
  templateId: integer("template_id").references(() => workoutTemplates.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  durationSec: integer("duration_sec").notNull().default(0),
  notes: text("notes").notNull().default(""),
});

export const workoutSets = pgTable("workout_sets", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => workoutSessions.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id")
    .notNull()
    .references(() => exercises.id, { onDelete: "cascade" }),
  setNumber: integer("set_number").notNull(),
  weightKg: doublePrecision("weight_kg").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  setType: text("set_type").notNull().default("normal"), // normal | warmup | dropset | failure
  completed: boolean("completed").notNull().default(false),
  isPr: boolean("is_pr").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
