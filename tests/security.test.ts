import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  ORDER_CREATE_RATE_LIMIT_MAX,
  ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
  ORDER_LOOKUP_RATE_LIMIT_MAX,
  StoreRepository,
} from "../src/lib/db";
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from "../src/lib/security-headers";
import { NodeSqliteExecutor } from "./helpers/node-sqlite-executor";

let currentRepo: StoreRepository;

vi.mock("@/lib/store-context", () => ({
  getStoreRepository: () => currentRepo,
  getSessionSecret: () => "test-session-secret-minimum-32-characters-long",
}));

import nextConfig from "../next.config";
import { middleware } from "../src/middleware";
import { POST as createOrderPost } from "../src/app/api/orders/route";
import { GET as lookupOrderGet } from "../src/app/api/orders/[code]/route";
import { POST as adminSetupPost } from "../src/app/api/admin/setup/route";

describe("Security headers (next.config.ts + middleware.ts)", () => {
  it("configures all required security headers globally in next.config.ts", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules).toBeDefined();
    expect(rules).toHaveLength(1);
    expect(rules![0].source).toBe("/:path*");

    const map = new Map(rules![0].headers.map((h) => [h.key, h.value]));
    for (const [key, expectedVal] of Object.entries(SECURITY_HEADERS)) {
      expect(map.get(key)).toBe(expectedVal);
    }
    expect(CONTENT_SECURITY_POLICY).not.toContain("'unsafe-eval'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
  });

  it("injects security headers in middleware for both HTML and API routes", () => {
    const paths = ["/", "/checkout", "/admin", "/api/orders", "/api/orders/BMC-202601"];
    for (const p of paths) {
      const req = new NextRequest(`https://shopbmc.anubis.id.vn${p}`);
      const res = middleware(req);
      expect(res.headers.get("Strict-Transport-Security")).toBe(
        "max-age=31536000; includeSubDomains"
      );
      expect(res.headers.get("Content-Security-Policy")).toBe(
        CONTENT_SECURITY_POLICY
      );
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("Referrer-Policy")).toBe(
        "strict-origin-when-cross-origin"
      );
      expect(res.headers.get("Permissions-Policy")).toBe(
        "geolocation=(), microphone=(), camera=()"
      );
    }
  });
});

describe("Order IP rate limiting & admin setup fail-closed", () => {
  let exec: NodeSqliteExecutor;

  beforeEach(() => {
    exec = new NodeSqliteExecutor();
    currentRepo = new StoreRepository(exec);
  });

  afterEach(() => {
    exec.close();
  });

  it("enforces sliding-window consumeRateLimit per key and resets after window expiry", async () => {
    const t0 = 1_750_000_000;
    const key = "order-create:ip:198.51.100.77";

    for (let i = 0; i < ORDER_CREATE_RATE_LIMIT_MAX; i++) {
      const res = await currentRepo.consumeRateLimit(
        key,
        ORDER_CREATE_RATE_LIMIT_MAX,
        ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
        t0 + i
      );
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(ORDER_CREATE_RATE_LIMIT_MAX - 1 - i);
    }

    const blocked = await currentRepo.consumeRateLimit(
      key,
      ORDER_CREATE_RATE_LIMIT_MAX,
      ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
      t0 + 30
    );
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBe(ORDER_CREATE_RATE_LIMIT_WINDOW_SEC - 30);

    // Other IP remains unaffected
    const otherIp = await currentRepo.consumeRateLimit(
      "order-create:ip:198.51.100.88",
      ORDER_CREATE_RATE_LIMIT_MAX,
      ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
      t0 + 30
    );
    expect(otherIp.allowed).toBe(true);

    // Window expires -> resets quota
    const afterExpiry = await currentRepo.consumeRateLimit(
      key,
      ORDER_CREATE_RATE_LIMIT_MAX,
      ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
      t0 + ORDER_CREATE_RATE_LIMIT_WINDOW_SEC
    );
    expect(afterExpiry.allowed).toBe(true);
    expect(afterExpiry.remaining).toBe(ORDER_CREATE_RATE_LIMIT_MAX - 1);
  });

  it("rate-limits POST /api/orders after 5 requests per IP without decrementing stock", async () => {
    const product = (await currentRepo.listProducts({ limit: 1 })).items[0];
    const initialStock = product.stock;

    const buildOrderReq = (ip: string) =>
      new NextRequest("https://shopbmc.anubis.id.vn/api/orders", {
        method: "POST",
        headers: {
          "cf-connecting-ip": ip,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          customerName: "Nguyễn Văn Test",
          phone: "0912345678",
          address: "123 Lê Lợi, Quận 1, TP. HCM",
          paymentMethod: "cod",
          items: [{ productId: product.id, variant: product.variants[0] ?? "4U G5", quantity: 1 }],
        }),
      });

    for (let i = 0; i < ORDER_CREATE_RATE_LIMIT_MAX; i++) {
      const res = await createOrderPost(buildOrderReq("203.0.113.10"));
      expect(res.status).toBe(201);
    }

    const blockedRes = await createOrderPost(buildOrderReq("203.0.113.10"));
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get("Retry-After"))).toBeGreaterThan(0);

    // Stock should only be decremented by the 5 allowed orders
    expect((await currentRepo.getProductById(product.id))?.stock).toBe(
      initialStock - ORDER_CREATE_RATE_LIMIT_MAX
    );

    // Different IP is not blocked
    const otherRes = await createOrderPost(buildOrderReq("203.0.113.11"));
    expect(otherRes.status).toBe(201);
  });

  it("rate-limits GET /api/orders/[code] after 20 lookups per IP", async () => {
    const makeLookupReq = (ip: string, code: string) =>
      new NextRequest(`https://shopbmc.anubis.id.vn/api/orders/${code}`, {
        method: "GET",
        headers: { "cf-connecting-ip": ip },
      });

    for (let i = 0; i < ORDER_LOOKUP_RATE_LIMIT_MAX; i++) {
      const code = i % 2 === 0 ? "BMC-202601" : `BMC-9999${String(i).padStart(2, "0")}`;
      const res = await lookupOrderGet(makeLookupReq("198.51.100.5", code), {
        params: Promise.resolve({ code }),
      });
      expect([200, 404]).toContain(res.status);
    }

    const blockedRes = await lookupOrderGet(
      makeLookupReq("198.51.100.5", "BMC-202601"),
      { params: Promise.resolve({ code: "BMC-202601" }) }
    );
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get("Retry-After"))).toBeGreaterThan(0);

    // Different IP succeeds
    const otherRes = await lookupOrderGet(
      makeLookupReq("198.51.100.6", "BMC-202601"),
      { params: Promise.resolve({ code: "BMC-202601" }) }
    );
    expect(otherRes.status).toBe(200);
  });

  it("fails closed on POST /api/admin/setup once an admin user exists", async () => {
    const firstReq = new NextRequest(
      "https://shopbmc.anubis.id.vn/api/admin/setup",
      {
        method: "POST",
        headers: {
          origin: "https://shopbmc.anubis.id.vn",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          identifier: "owner@shopbmc.vn",
          password: "StrongPassphrase!2026",
        }),
      }
    );
    const firstRes = await adminSetupPost(firstReq);
    expect(firstRes.status).toBe(201);
    expect(await currentRepo.hasAdminUser()).toBe(true);

    // Second setup attempt must immediately fail closed with 403 even with invalid/different body
    const secondReq = new NextRequest(
      "https://shopbmc.anubis.id.vn/api/admin/setup",
      {
        method: "POST",
        headers: {
          origin: "https://shopbmc.anubis.id.vn",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          identifier: "attacker@evil.test",
          password: "short",
        }),
      }
    );
    const secondRes = await adminSetupPost(secondReq);
    expect(secondRes.status).toBe(403);
  });
});
