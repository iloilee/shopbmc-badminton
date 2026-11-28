import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getSessionSecret, getStoreRepository } from "./store-context";

export const HTTPS_COOKIE_NAME = "__Host-sid";
export const HTTP_COOKIE_NAME = "sid";
export const SESSION_ABSOLUTE_TTL_SECONDS = 8 * 60 * 60;
export const SESSION_IDLE_TTL_SECONDS = 30 * 60;
const PBKDF2_ITERATIONS = 100_000;

// Fixed dummy salt/hash used when account does not exist to keep login timing uniform
export const DUMMY_PASSWORD_SALT = "AAAAAAAAAAAAAAAAAAAAAA";
export const DUMMY_PASSWORD_HASH = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
} as const;

export interface AuthenticatedAdminSession {
  sessionIdHash: string;
  userId: number;
  username: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function applyPepper(
  password: string,
  pepperOverride?: string | null
): Promise<Uint8Array> {
  const pepper =
    pepperOverride !== undefined ? pepperOverride : getSessionSecret();
  const enc = new TextEncoder();
  const pwBytes = enc.encode(password);
  if (!pepper) {
    return pwBytes;
  }
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(pepper),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    pwBytes.buffer.slice(pwBytes.byteOffset, pwBytes.byteOffset + pwBytes.byteLength) as ArrayBuffer
  );
  return new Uint8Array(sig);
}

async function derivePbkdf2(
  password: string,
  salt: Uint8Array,
  pepperOverride?: string | null
): Promise<Uint8Array> {
  const material = await applyPepper(password, pepperOverride);
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    material.buffer.slice(material.byteOffset, material.byteOffset + material.byteLength) as ArrayBuffer,
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
    },
    baseKey,
    256
  );
  return new Uint8Array(bits);
}

export async function hashPassword(
  password: string,
  pepperOverride?: string | null
): Promise<{ hash: string; salt: string }> {
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const derived = await derivePbkdf2(password, salt, pepperOverride);
  return {
    hash: toBase64Url(derived),
    salt: toBase64Url(salt),
  };
}

export async function verifyPassword(
  password: string,
  storedHash: string,
  storedSalt: string,
  pepperOverride?: string | null
): Promise<boolean> {
  try {
    const salt = fromBase64Url(storedSalt);
    const expected = fromBase64Url(storedHash);
    const derived = await derivePbkdf2(password, salt, pepperOverride);
    return constantTimeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateOpaqueSessionToken(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function hashSessionToken(rawToken: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(rawToken)
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function isHttpsRequest(req: NextRequest): boolean {
  return (
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https"
  );
}

export function getSessionCookieName(isHttps: boolean): string {
  return isHttps ? HTTPS_COOKIE_NAME : HTTP_COOKIE_NAME;
}

export function buildSessionCookieOptions(isHttps: boolean, maxAge?: number) {
  return {
    name: getSessionCookieName(isHttps),
    httpOnly: true,
    sameSite: "strict" as const,
    path: "/",
    secure: isHttps,
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}

export function verifySameOrigin(req: NextRequest): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;

  const expectedOrigin = req.nextUrl.origin;
  const origin = req.headers.get("origin");
  if (origin) {
    return origin === expectedOrigin;
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === expectedOrigin;
    } catch {
      return false;
    }
  }

  return true;
}

export async function readSessionTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return (
    store.get(HTTPS_COOKIE_NAME)?.value ??
    store.get(HTTP_COOKIE_NAME)?.value ??
    null
  );
}

export async function getAuthenticatedAdminSession(): Promise<AuthenticatedAdminSession | null> {
  const rawToken = await readSessionTokenFromCookies();
  if (!rawToken) return null;

  const sessionIdHash = await hashSessionToken(rawToken);
  const repo = getStoreRepository();
  const session = await repo.getSessionWithUser(sessionIdHash);
  if (!session) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    nowSec > session.expiresAt ||
    nowSec - session.lastSeenAt > SESSION_IDLE_TTL_SECONDS
  ) {
    await repo.deleteSession(sessionIdHash);
    return null;
  }

  if (nowSec - session.lastSeenAt >= 60) {
    await repo.touchSession(sessionIdHash, nowSec);
  }

  return {
    sessionIdHash,
    userId: session.userId,
    username: session.username,
  };
}

export async function getAuthenticatedAdmin(): Promise<string | null> {
  const session = await getAuthenticatedAdminSession();
  return session ? session.username : null;
}
