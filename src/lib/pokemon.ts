export type StarterId = "machop" | "charmander" | "bulbasaur" | "squirtle" | "pikachu" | "riolu";

export interface StarterLine {
  id: StarterId;
  accent: string;
  stages: [
    { name: string; title: string; minLevel: 1; emoji: string },
    { name: string; title: string; minLevel: 5; emoji: string },
    { name: string; title: string; minLevel: 10; emoji: string },
  ];
}

export const STARTER_LINES: Record<StarterId, StarterLine> = {
  machop: {
    id: "machop",
    accent: "#10B981",
    stages: [
      { name: "Machop", title: "Novice Lifter", minLevel: 1, emoji: "💪" },
      { name: "Machoke", title: "Iron Grinder", minLevel: 5, emoji: "🏋️" },
      { name: "Machamp", title: "4-Arm Titan", minLevel: 10, emoji: "👑" },
    ],
  },
  charmander: {
    id: "charmander",
    accent: "#F97316",
    stages: [
      { name: "Charmander", title: "Flame Rookie", minLevel: 1, emoji: "🔥" },
      { name: "Charmeleon", title: "Blaze Striker", minLevel: 5, emoji: "🌋" },
      { name: "Charizard", title: "Apex Dragon", minLevel: 10, emoji: "🐉" },
    ],
  },
  bulbasaur: {
    id: "bulbasaur",
    accent: "#22C55E",
    stages: [
      { name: "Bulbasaur", title: "Macro Sprout", minLevel: 1, emoji: "🌱" },
      { name: "Ivysaur", title: "Clean Bulk Pro", minLevel: 5, emoji: "🌿" },
      { name: "Venusaur", title: "Overgrow Master", minLevel: 10, emoji: "🌺" },
    ],
  },
  squirtle: {
    id: "squirtle",
    accent: "#38BDF8",
    stages: [
      { name: "Squirtle", title: "Hydration Cadet", minLevel: 1, emoji: "💧" },
      { name: "Wartortle", title: "Flow Athlete", minLevel: 5, emoji: "🌊" },
      { name: "Blastoise", title: "Hydro Tank", minLevel: 10, emoji: "🛡️" },
    ],
  },
  pikachu: {
    id: "pikachu",
    accent: "#EAB308",
    stages: [
      { name: "Pichu", title: "Spark Starter", minLevel: 1, emoji: "⚡" },
      { name: "Pikachu", title: "Volt Sprinter", minLevel: 5, emoji: "🌩️" },
      { name: "Raichu", title: "Thunder Ace", minLevel: 10, emoji: "🏆" },
    ],
  },
  riolu: {
    id: "riolu",
    accent: "#6366F1",
    stages: [
      { name: "Riolu", title: "Aura Seeker", minLevel: 1, emoji: "🥋" },
      { name: "Lucario", title: "Aura Striker", minLevel: 5, emoji: "🔵" },
      { name: "Mega Lucario", title: "Aura Champion", minLevel: 10, emoji: "✨" },
    ],
  },
};

export interface GymBadge {
  id: string;
  name: string;
  icon: string;
  requirement: string;
  color: string;
  unlocked: boolean;
}

export interface TrainerProgressInput {
  starterId: StarterId;
  totalMeals: number;
  totalWorkouts: number;
  totalPrs: number;
  streakDays: number;
  maxWaterMl: number;
  targetWaterMl: number;
  favoriteWorkouts: number;
}

export interface TrainerStatus {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  partnerName: string;
  partnerTitle: string;
  partnerEmoji: string;
  evolutionStage: 1 | 2 | 3;
  accent: string;
  badges: GymBadge[];
  unlockedCount: number;
}

export function computeTrainerStatus(input: TrainerProgressInput): TrainerStatus {
  const xp =
    input.totalMeals * 15 +
    input.totalWorkouts * 120 +
    input.totalPrs * 50 +
    input.streakDays * 30 +
    input.favoriteWorkouts * 25;

  const xpPerLevel = 250;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentLevelXp = xp % xpPerLevel;
  const progressPct = Math.min(100, Math.round((currentLevelXp / xpPerLevel) * 100));

  const line = STARTER_LINES[input.starterId] ?? STARTER_LINES.machop;
  const stageIdx: 0 | 1 | 2 = level >= 10 ? 2 : level >= 5 ? 1 : 0;
  const stage = line.stages[stageIdx];

  const badges: GymBadge[] = [
    {
      id: "boulder",
      name: "Boulder Badge",
      icon: "🪨",
      requirement: "Complete 1 workout",
      color: "#94A3B8",
      unlocked: input.totalWorkouts >= 1,
    },
    {
      id: "cascade",
      name: "Cascade Badge",
      icon: "💧",
      requirement: "Hit daily water goal",
      color: "#38BDF8",
      unlocked: input.maxWaterMl >= input.targetWaterMl,
    },
    {
      id: "thunder",
      name: "Thunder Badge",
      icon: "⚡",
      requirement: "Reach a 3-day streak",
      color: "#EAB308",
      unlocked: input.streakDays >= 3,
    },
    {
      id: "rainbow",
      name: "Rainbow Badge",
      icon: "🌿",
      requirement: "Log 10+ meals",
      color: "#22C55E",
      unlocked: input.totalMeals >= 10,
    },
    {
      id: "volcano",
      name: "Volcano Badge",
      icon: "🔥",
      requirement: "Hit your first 🏆 PR",
      color: "#F97316",
      unlocked: input.totalPrs >= 1,
    },
    {
      id: "marsh",
      name: "Marsh Badge",
      icon: "🔮",
      requirement: "Complete 5 workouts",
      color: "#A855F7",
      unlocked: input.totalWorkouts >= 5,
    },
    {
      id: "glacier",
      name: "Glacier Badge",
      icon: "❄️",
      requirement: "Reach a 7-day streak",
      color: "#06B6D4",
      unlocked: input.streakDays >= 7,
    },
    {
      id: "champion",
      name: "Champion Badge",
      icon: "🐉",
      requirement: "Reach Level 10 (Final Evo)",
      color: "#84CC16",
      unlocked: level >= 10,
    },
  ];

  return {
    xp,
    level,
    currentLevelXp,
    nextLevelXp: xpPerLevel,
    progressPct,
    partnerName: stage.name,
    partnerTitle: stage.title,
    partnerEmoji: stage.emoji,
    evolutionStage: (stageIdx + 1) as 1 | 2 | 3,
    accent: line.accent,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
  };
}
