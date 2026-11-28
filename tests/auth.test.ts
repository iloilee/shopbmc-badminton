import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "../src/lib/auth";

describe("admin auth helpers", () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "test-password-123";
    process.env.ADMIN_SESSION_SECRET = "test-secret-key-32-chars-minimum";
  });

  afterEach(() => {
    process.env = { ...prevEnv };
  });

  it("verifies valid admin credentials and rejects invalid ones", () => {
    expect(verifyAdminCredentials("admin", "test-password-123")).toBe(true);
    expect(verifyAdminCredentials("admin", "wrong-pass")).toBe(false);
    expect(verifyAdminCredentials("other", "test-password-123")).toBe(false);
  });

  it("fails closed when env secrets are missing", () => {
    delete process.env.ADMIN_SESSION_SECRET;
    expect(verifyAdminCredentials("admin", "test-password-123")).toBe(false);
    expect(() => createAdminSessionToken("admin")).toThrow();
  });

  it("creates and verifies signed session tokens, rejecting tampered tokens", () => {
    const token = createAdminSessionToken("admin");
    const verified = verifyAdminSessionToken(token);
    expect(verified?.sub).toBe("admin");

    const tampered = token.slice(0, -4) + "AAAA";
    expect(verifyAdminSessionToken(tampered)).toBeNull();
    expect(verifyAdminSessionToken(undefined)).toBeNull();
  });
});
