import { describe, it, expect } from "vitest";
import { hashPasscode, verifyPasscode } from "./auth";

describe("passcode hashing and verification", () => {
  it("hashes with random salt and verifies matching passcode", () => {
    const h1 = hashPasscode("budok2026");
    const h2 = hashPasscode("budok2026");
    expect(h1).not.toBe(h2);
    expect(verifyPasscode("budok2026", h1)).toBe(true);
    expect(verifyPasscode("wrongpass", h1)).toBe(false);
  });
});
