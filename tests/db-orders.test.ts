import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StoreRepository, StoreServiceError } from "../src/lib/db";

const SEED_PATH = path.resolve(__dirname, "../data/products.json");

describe("StoreRepository (in-memory SQLite)", () => {
  let repo: StoreRepository;

  beforeEach(() => {
    repo = new StoreRepository(":memory:", SEED_PATH);
  });

  afterEach(() => {
    repo.close();
  });

  it("seeds all 60 products and 2 demo orders", () => {
    const all = repo.listProducts({ limit: 100 });
    expect(all.total).toBe(60);
    expect(all.items).toHaveLength(60);
    expect(repo.getOrderByCode("BMC-202601")?.customerName).toBe("Trần Minh Tuấn");
    expect(repo.getOrderByCode("BMC-202602")?.status).toBe("delivered");
  });

  it("handles SQL injection payloads safely in search query", () => {
    const res = repo.listProducts({ q: "'; DROP TABLE products; --" });
    expect(res.total).toBe(0);
    expect(repo.listProducts({ limit: 100 }).total).toBe(60);
  });

  it("creates transactional order, computes server price, and decrements stock", () => {
    const first = repo.listProducts({ category: "rackets", limit: 1 }).items[0];
    const initialStock = first.stock;

    const order = repo.createOrder({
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
    expect(repo.getProductById(first.id)?.stock).toBe(initialStock - 2);
  });

  it("rolls back order creation if stock is insufficient", () => {
    const first = repo.listProducts({ limit: 1 }).items[0];
    const beforeOrders = repo.listOrders().length;

    expect(() =>
      repo.createOrder({
        customerName: "Khách Test",
        phone: "0912345678",
        address: "100 Nguyễn Huệ, TP. HCM",
        paymentMethod: "cod",
        items: [{ productId: first.id, variant: "4U G5", quantity: first.stock + 5 }],
      })
    ).toThrow(StoreServiceError);

    expect(repo.listOrders().length).toBe(beforeOrders);
    expect(repo.getProductById(first.id)?.stock).toBe(first.stock);
  });

  it("supports admin product CRUD and order status updates", () => {
    const created = repo.createProduct({
      name: "Yonex Astrox 99 Pro Test",
      brand: "Yonex",
      category: "rackets",
      price: 4_200_000,
      image: "/images/vot-cau-long-yonex-astrox-88s-pro-2024-chinh-hang_1710988489.webp",
      stock: 12,
      variants: ["3U G5", "4U G5"],
      specs: { "Thương hiệu": "Yonex" },
      description: "Sản phẩm test thêm mới từ trang quản trị.",
    });

    expect(created.id).toBeGreaterThan(60);

    const updated = repo.updateProduct(created.id, { price: 4_100_000, stock: 8 });
    expect(updated?.price).toBe(4_100_000);
    expect(updated?.stock).toBe(8);

    const updatedOrder = repo.updateOrderStatus("BMC-202601", "delivered");
    expect(updatedOrder?.status).toBe("delivered");

    expect(repo.deleteProduct(created.id)).toBe(true);
    expect(repo.getProductById(created.id)).toBeNull();
  });
});
