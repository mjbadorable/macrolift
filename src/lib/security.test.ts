import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { csvEscape, dateSchema } from "./validation";

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("API key & secret leak guardrails", () => {
  const root = process.cwd();

  it("never exposes secrets via NEXT_PUBLIC_ client env vars in src/", () => {
    const files = walkFiles(path.join(root, "src")).filter(
      (f) => !f.endsWith("security.test.ts")
    );
    const forbidden = /NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN|DATABASE|PIN|GEMINI)/;
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `Forbidden client secret in ${file}`).not.toMatch(forbidden);
    }
  });

  it("passes GEMINI_API_KEY via HTTP header instead of URL query string", () => {
    const aiRoute = fs.readFileSync(
      path.join(root, "src", "app", "api", "food", "ai-estimate", "route.ts"),
      "utf8"
    );
    expect(aiRoute).toContain('"x-goog-api-key"');
    expect(aiRoute).not.toContain("?key=");
  });

  it("ignores .env and .env.local in .gitignore", () => {
    const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
    expect(gitignore).toContain(".env.local");
    expect(gitignore).toContain(".env*.local");
    expect(gitignore).toContain("/.data/");
  });

  it("disables production sourcemaps and X-Powered-By header in next.config.ts", () => {
    const nextCfg = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
    expect(nextCfg).toContain("poweredByHeader: false");
    expect(nextCfg).toContain("productionBrowserSourceMaps: false");
    expect(nextCfg).toContain("Strict-Transport-Security");
  });

  it("neutralizes CSV formula injection prefixes", () => {
    expect(csvEscape("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(csvEscape("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(csvEscape("@malicious")).toBe("'@malicious");
    expect(csvEscape("Chicken Adobo")).toBe("Chicken Adobo");
  });

  it("rejects invalid calendar dates like 2026-99-99", () => {
    expect(dateSchema.safeParse("2026-12-31").success).toBe(true);
    expect(dateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(dateSchema.safeParse("2026-99-99").success).toBe(false);
  });
});
