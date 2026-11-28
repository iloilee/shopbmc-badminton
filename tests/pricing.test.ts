import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  COUPON_MAX_DISCOUNT,
  STANDARD_SHIPPING_FEE,
} from "../src/lib/pricing";

describe("calculateOrderTotals", () => {
  it("adds standard shipping fee for orders under 2,000,000đ", () => {
    const res = calculateOrderTotals([{ unitPrice: 400_000, quantity: 1 }]);
    expect(res.subtotal).toBe(400_000);
    expect(res.discount).toBe(0);
    expect(res.shippingFee).toBe(STANDARD_SHIPPING_FEE);
    expect(res.total).toBe(430_000);
    expect(res.appliedCoupon).toBeNull();
  });

  it("grants free shipping at or above 2,000,000đ", () => {
    const res = calculateOrderTotals([{ unitPrice: 2_000_000, quantity: 1 }]);
    expect(res.shippingFee).toBe(0);
    expect(res.total).toBe(2_000_000);
  });

  it("applies BMC10 10% discount when subtotal >= 500,000đ", () => {
    const res = calculateOrderTotals(
      [{ unitPrice: 1_500_000, quantity: 1 }],
      "bmc10"
    );
    expect(res.discount).toBe(150_000);
    expect(res.appliedCoupon).toBe("BMC10");
    expect(res.shippingFee).toBe(STANDARD_SHIPPING_FEE);
    expect(res.total).toBe(1_380_000);
  });

  it("caps BMC10 discount at 500,000đ on large orders", () => {
    const res = calculateOrderTotals(
      [{ unitPrice: 8_000_000, quantity: 1 }],
      "BMC10"
    );
    expect(res.discount).toBe(COUPON_MAX_DISCOUNT);
    expect(res.shippingFee).toBe(0);
    expect(res.total).toBe(7_500_000);
  });

  it("rejects BMC10 if subtotal is under 500,000đ", () => {
    const res = calculateOrderTotals(
      [{ unitPrice: 300_000, quantity: 1 }],
      "BMC10"
    );
    expect(res.discount).toBe(0);
    expect(res.appliedCoupon).toBeNull();
    expect(res.couponError).toContain("500.000");
  });

  it("returns couponError for invalid coupon code", () => {
    const res = calculateOrderTotals(
      [{ unitPrice: 1_000_000, quantity: 1 }],
      "INVALID"
    );
    expect(res.discount).toBe(0);
    expect(res.couponError).toContain("không hợp lệ");
  });
});
