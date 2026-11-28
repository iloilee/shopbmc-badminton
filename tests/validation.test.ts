import { describe, expect, it } from "vitest";
import {
  adminSetupSchema,
  createOrderSchema,
  productPayloadSchema,
} from "../src/lib/validation";

describe("validation schemas", () => {
  it("accepts valid checkout payload", () => {
    const parsed = createOrderSchema.safeParse({
      customerName: "Nguyễn Văn An",
      phone: "0901234567",
      email: "an@example.com",
      address: "123 Lê Lợi, Quận 1, TP. HCM",
      paymentMethod: "cod",
      couponCode: "BMC10",
      items: [{ productId: 1, variant: "4U G5", quantity: 1 }],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid phone, empty cart, and extreme quantity", () => {
    const badPhone = createOrderSchema.safeParse({
      customerName: "An",
      phone: "12345",
      address: "123 Lê Lợi, Quận 1",
      paymentMethod: "cod",
      items: [{ productId: 1, variant: "4U G5", quantity: 1 }],
    });
    expect(badPhone.success).toBe(false);

    const emptyCart = createOrderSchema.safeParse({
      customerName: "An",
      phone: "0901234567",
      address: "123 Lê Lợi, Quận 1",
      paymentMethod: "cod",
      items: [],
    });
    expect(emptyCart.success).toBe(false);

    const badQty = createOrderSchema.safeParse({
      customerName: "An",
      phone: "0901234567",
      address: "123 Lê Lợi, Quận 1",
      paymentMethod: "cod",
      items: [{ productId: 1, variant: "4U G5", quantity: 150 }],
    });
    expect(badQty.success).toBe(false);
  });

  it("rejects negative price and unsafe javascript: image URLs", () => {
    const badImg = productPayloadSchema.safeParse({
      name: "Vợt Test",
      brand: "Yonex",
      category: "rackets",
      price: 1_500_000,
      image: "javascript:alert(1)",
      stock: 10,
      variants: ["4U G5"],
      specs: { "Thương hiệu": "Yonex" },
      description: "Mô tả sản phẩm hợp lệ trên 10 ký tự.",
    });
    expect(badImg.success).toBe(false);

    const badPrice = productPayloadSchema.safeParse({
      name: "Vợt Test",
      brand: "Yonex",
      category: "rackets",
      price: -100,
      image: "/images/logo_bmc2.png",
      stock: 10,
      variants: ["4U G5"],
      specs: {},
      description: "Mô tả sản phẩm hợp lệ trên 10 ký tự.",
    });
    expect(badPrice.success).toBe(false);
  });

  it("validates initial admin setup credentials strictly", () => {
    expect(
      adminSetupSchema.safeParse({
        username: "iloilee_admin",
        password: "StrongPass99",
      }).success
    ).toBe(true);

    expect(
      adminSetupSchema.safeParse({
        username: "ab",
        password: "StrongPass99",
      }).success
    ).toBe(false);

    expect(
      adminSetupSchema.safeParse({
        username: "admin",
        password: "onlyletters",
      }).success
    ).toBe(false);
  });
});
