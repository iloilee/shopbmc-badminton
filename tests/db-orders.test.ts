import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  generateOpaqueSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../src/lib/auth";
import {
  RATE_LIMIT_MAX_FAILS,
  StoreRepository,
  StoreServiceError,
} from "../src/lib/db";
import { NodeSqliteExecutor } from "./helpers/node-sqlite-executor";

describe("StoreRepository (async D1-compatible SQLite)", () => {
  let exec: NodeSqliteExecutor;
  let repo: StoreRepository;

  beforeEach(() => {
    exec = new NodeSqliteExecutor();
    repo = new StoreRepository(exec);
  });

  afterEach(() => {
    exec.close();
  });

  it("seeds all 60 products and 2 demo orders with zero initial admin_users", async () => {
    const all = await repo.listProducts({ limit: 100 });
    expect(all.total).toBe(60);
    expect(all.items).toHaveLength(60);
    expect((await repo.getOrderByCode("BMC-202601"))?.customerName).toBe(
      "Trần Minh Tuấn"
    );
    expect((await repo.getOrderByCode("BMC-202602"))?.status).toBe("delivered");
    expect(await repo.hasAdminUser()).toBe(false);
  });

  it("handles SQL injection payloads safely in search query", async () => {
    const res = await repo.listProducts({
      q: "'; DROP TABLE products; --",
    });
    expect(res.total).toBe(0);
    expect((await repo.listProducts({ limit: 100 })).total).toBe(60);
  });

  it("creates transactional order, computes server price, and decrements stock", async () => {
    const first = (await repo.listProducts({ category: "rackets", limit: 1 }))
      .items[0];
    const initialStock = first.stock;

    const order = await repo.createOrder({
      customerName: "Lê Minh Khoa",
      phone: "0912345678",
      address: "88 Hai Bà Trưng, Quận 1, TP. HCM",
      paymentMethod: "cod",
      couponCode: "BMC10",
      items: [{ productId: first.id, variant: "4U G5", quantity: 2 }],
    });

    expect(order.code).toMatch(/^BMC-\d{6}$/);
    expect(order.subtotal).toBe(first.price * 2);
    expect(order.discount).toBeGreaterThan(0);
    expect((await repo.getProductById(first.id))?.stock).toBe(
      initialStock - 2
    );
  });

  it("rejects order creation if stock is insufficient without modifying stock or orders", async () => {
    const first = (await repo.listProducts({ limit: 1 })).items[0];
    const beforeOrders = (await repo.listOrders()).length;

    await expect(
      repo.createOrder({
        customerName: "Khách Test",
        phone: "0912345678",
        address: "100 Nguyễn Huệ, TP. HCM",
        paymentMethod: "cod",
        items: [
          { productId: first.id, variant: "4U G5", quantity: first.stock + 5 },
        ],
      })
    ).rejects.toThrow(StoreServiceError);

    expect((await repo.listOrders()).length).toBe(beforeOrders);
    expect((await repo.getProductById(first.id))?.stock).toBe(first.stock);
  });

  it("supports admin product CRUD and order status updates", async () => {
    const created = await repo.createProduct({
      name: "Yonex Astrox 99 Pro Test",
      brand: "Yonex",
      category: "rackets",
      price: 4_200_000,
      image:
        "/images/vot-cau-long-yonex-astrox-88s-pro-2024-chinh-hang_1710988489.webp",
      stock: 12,
      variants: ["3U G5", "4U G5"],
      specs: { "Thương hiệu": "Yonex" },
      description: "Sản phẩm test thêm mới từ trang quản trị.",
    });

    expect(created.id).toBeGreaterThan(60);

    const updated = await repo.updateProduct(created.id, {
      price: 4_100_000,
      stock: 8,
    });
    expect(updated?.price).toBe(4_100_000);
    expect(updated?.stock).toBe(8);

    const updatedOrder = await repo.updateOrderStatus("BMC-202601", "delivered");
    expect(updatedOrder?.status).toBe("delivered");

    expect(await repo.deleteProduct(created.id)).toBe(true);
    expect(await repo.getProductById(created.id)).toBeNull();
  });

  it("supports email identifier (case-insensitive) and enforces single-admin lock", async () => {
    expect(await repo.hasAdminUser()).toBe(false);
    const { hash, salt } = await hashPassword("OwnerPass123", "pepper");
    const created = await repo.createInitialAdmin(
      "ThanLongKo@Gmail.com",
      hash,
      salt
    );
    expect(created.username).toBe("thanlongko@gmail.com");
    expect(await repo.hasAdminUser()).toBe(true);

    const fetched = await repo.getAdminUserByUsername("THANLONGKO@gmail.com");
    expect(fetched).not.toBeNull();
    expect(
      await verifyPassword(
        "OwnerPass123",
        fetched!.passwordHash,
        fetched!.passwordSalt,
        "pepper"
      )
    ).toBe(true);

    await expect(
      repo.createInitialAdmin("attacker@example.com", hash, salt)
    ).rejects.toThrow(StoreServiceError);
  });

  it("manages opaque server sessions, rotation, and all-device revocation", async () => {
    const { hash, salt } = await hashPassword("OwnerPass123", "pepper");
    const user = await repo.createInitialAdmin(
      "thanlongko@gmail.com",
      hash,
      salt
    );

    const tokenA = generateOpaqueSessionToken();
    const hashA = await hashSessionToken(tokenA);
    const tokenB = generateOpaqueSessionToken();
    const hashB = await hashSessionToken(tokenB);
    const now = Math.floor(Date.now() / 1000);

    await repo.createSession(hashA, user.id, "UA1", "1.1.1.1", now, now + 3600);
    await repo.createSession(hashB, user.id, "UA2", "2.2.2.2", now, now + 3600);

    expect((await repo.getSessionWithUser(hashA))?.username).toBe(
      "thanlongko@gmail.com"
    );

    await repo.deleteSession(hashA);
    expect(await repo.getSessionWithUser(hashA)).toBeNull();
    expect(await repo.getSessionWithUser(hashB)).not.toBeNull();

    await repo.deleteAllUserSessions(user.id);
    expect(await repo.getSessionWithUser(hashB)).toBeNull();
  });

  it("blocks login after 5 failed attempts and clears window on success", async () => {
    const now = 1_700_000_000;
    const keys = ["ip:203.0.113.10", "acct:thanlongko@gmail.com"];

    for (let i = 0; i < RATE_LIMIT_MAX_FAILS; i++) {
      expect((await repo.checkRateLimit(keys, now + i)).blocked).toBe(false);
      await repo.recordFailedAttempt(keys, now + i);
    }

    const blocked = await repo.checkRateLimit(keys, now + 10);
    expect(blocked.blocked).toBe(true);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    await repo.clearFailedAttempts(keys);
    expect((await repo.checkRateLimit(keys, now + 10)).blocked).toBe(false);
  });
});
