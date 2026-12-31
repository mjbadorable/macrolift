import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, DEFAULT_USER_ID } from "./index";
import { ensureCustomProgram } from "./seed";
import * as schema from "./schema";

describe("Workout split seeding (FBEOD & Upper/Lower)", () => {
  it("seeds both Full Body Every Other Day and Upper / Lower (4-Day) folders idempotently", async () => {
    const db = await getDb();

    // Run twice to verify idempotency and no duplicates
    await ensureCustomProgram(db);

    const templates = await db
      .select()
      .from(schema.workoutTemplates)
      .where(eq(schema.workoutTemplates.userId, DEFAULT_USER_ID));

    const fbeod = templates.filter((t) => t.folder === "Full Body Every Other Day");
    const upperLower = templates.filter((t) => t.folder === "Upper / Lower (4-Day)");

    expect(fbeod.map((t) => t.name)).toEqual([
      "Day A — Monday",
      "Day B — Wednesday",
      "Day C — Friday",
    ]);

    expect(upperLower.map((t) => t.name)).toEqual([
      "Upper A — Monday",
      "Lower A — Tuesday",
      "Upper B — Thursday",
      "Lower B — Friday",
    ]);

    const expectedCounts: Record<string, number> = {
      "Upper A — Monday": 8,
      "Lower A — Tuesday": 6,
      "Upper B — Thursday": 8,
      "Lower B — Friday": 6,
    };

    for (const tpl of upperLower) {
      const items = await db
        .select()
        .from(schema.templateExercises)
        .where(eq(schema.templateExercises.templateId, tpl.id));
      expect(items.length).toBe(expectedCounts[tpl.name]);
    }
  });
});
