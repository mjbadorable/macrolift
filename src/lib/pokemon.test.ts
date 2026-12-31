import { describe, it, expect } from "vitest";
import { computeTrainerStatus } from "./pokemon";

describe("Pokémon trainer progression engine", () => {
  it("starts at Level 1 stage 1 with 0 progress", () => {
    const status = computeTrainerStatus({
      starterId: "machop",
      totalMeals: 0,
      totalWorkouts: 0,
      totalPrs: 0,
      streakDays: 0,
      maxWaterMl: 0,
      targetWaterMl: 3000,
      favoriteWorkouts: 0,
    });
    expect(status.level).toBe(1);
    expect(status.partnerName).toBe("Machop");
    expect(status.evolutionStage).toBe(1);
    expect(status.unlockedCount).toBe(0);
  });

  it("evolves partner at Level 5 and Level 10 and unlocks Gym Badges", () => {
    const mid = computeTrainerStatus({
      starterId: "charmander",
      totalMeals: 12,
      totalWorkouts: 6,
      totalPrs: 3,
      streakDays: 4,
      maxWaterMl: 3000,
      targetWaterMl: 3000,
      favoriteWorkouts: 1,
    });
    expect(mid.level).toBeGreaterThanOrEqual(5);
    expect(mid.partnerName).toBe("Charmeleon");
    expect(mid.unlockedCount).toBeGreaterThanOrEqual(5);

    const champ = computeTrainerStatus({
      starterId: "riolu",
      totalMeals: 40,
      totalWorkouts: 15,
      totalPrs: 10,
      streakDays: 14,
      maxWaterMl: 3200,
      targetWaterMl: 3000,
      favoriteWorkouts: 2,
    });
    expect(champ.level).toBeGreaterThanOrEqual(10);
    expect(champ.partnerName).toBe("Mega Lucario");
    expect(champ.evolutionStage).toBe(3);
    expect(champ.unlockedCount).toBe(8);
  });
});
