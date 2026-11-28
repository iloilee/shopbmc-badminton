import { describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  hashPassword,
  verifyAdminSessionToken,
  verifyPassword,
} from "../src/lib/auth";

const TEST_SECRET = "test-session-secret-minimum-32-characters-long";

describe("Web Crypto admin auth helpers", () => {
  it("hashes and verifies passwords with PBKDF2-SHA256", async () => {
    const { hash, salt } = await hashPassword("ShopBMC2026");
    expect(await verifyPassword("ShopBMC2026", hash, salt)).toBe(true);
    expect(await verifyPassword("WrongPassword1", hash, salt)).toBe(false);
  });

  it("creates and verifies HMAC-SHA256 session tokens and rejects tampered tokens", async () => {
    const token = await createAdminSessionToken("owner_admin", TEST_SECRET);
    const verified = await verifyAdminSessionToken(token, TEST_SECRET);
    expect(verified?.sub).toBe("owner_admin");

    const tampered = token.slice(0, -4) + "AAAA";
    expect(await verifyAdminSessionToken(tampered, TEST_SECRET)).toBeNull();
    expect(await verifyAdminSessionToken(undefined, TEST_SECRET)).toBeNull();
  });

  it("fails closed when session secret is missing", async () => {
    await expect(
      createAdminSessionToken("owner_admin", "")
    ).rejects.toThrow();
    expect(await verifyAdminSessionToken("abc.def", "")).toBeNull();
  });
});
