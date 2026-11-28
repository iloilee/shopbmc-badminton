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

  it("accepts email or username and enforces NIST/CodeGuard password policy", () => {
    const emailSetup = adminSetupSchema.safeParse({
      identifier: "ThanLongKo@Gmail.com",
      password: "My Badminton Passphrase!",
    });
    expect(emailSetup.success).toBe(true);
    if (emailSetup.success) {
      expect(emailSetup.data.identifier).toBe("thanlongko@gmail.com");
    }

    expect(
      adminSetupSchema.safeParse({
        identifier: "iloilee_admin",
        password: "cụm-mật-khẩu-tiếng-việt",
      }).success
    ).toBe(true);

    expect(
      adminSetupSchema.safeParse({
        identifier: "ab",
        password: "validpassphrase",
      }).success
    ).toBe(false);

    // Reject common breached password
    expect(
      adminSetupSchema.safeParse({
        identifier: "thanlongko@gmail.com",
        password: "password123",
      }).success
    ).toBe(false);
  });
});
