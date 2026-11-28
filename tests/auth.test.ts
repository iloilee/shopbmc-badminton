import { describe, expect, it } from "vitest";
import {
  generateOpaqueSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../src/lib/auth";

const TEST_PEPPER = "test-session-secret-minimum-32-characters-long";

describe("Web Crypto production auth helpers", () => {
  it("hashes and verifies passwords with PBKDF2-SHA256 + pepper", async () => {
    const { hash, salt } = await hashPassword("ShopBMC Passphrase 2026!", TEST_PEPPER);
    expect(
      await verifyPassword("ShopBMC Passphrase 2026!", hash, salt, TEST_PEPPER)
    ).toBe(true);
    expect(
      await verifyPassword("WrongPassword1", hash, salt, TEST_PEPPER)
    ).toBe(false);
    // Different pepper must fail verification
    expect(
      await verifyPassword("ShopBMC Passphrase 2026!", hash, salt, "other-pepper")
    ).toBe(false);
  });

  it("generates high-entropy opaque tokens and deterministic SHA-256 hashes", async () => {
    const token1 = generateOpaqueSessionToken();
    const token2 = generateOpaqueSessionToken();
    expect(token1).not.toBe(token2);
    expect(token1.length).toBeGreaterThanOrEqual(40);

    const h1 = await hashSessionToken(token1);
    const h2 = await hashSessionToken(token1);
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
  });
});
