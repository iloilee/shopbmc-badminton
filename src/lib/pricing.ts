export const FREE_SHIPPING_THRESHOLD = 2_000_000;
export const STANDARD_SHIPPING_FEE = 30_000;
export const DEMO_COUPON_CODE = "BMC10";
export const COUPON_MIN_SUBTOTAL = 500_000;
export const COUPON_MAX_DISCOUNT = 500_000;

export interface PricingLine {
  unitPrice: number;
  quantity: number;
}

export interface PricingResult {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  appliedCoupon: string | null;
  couponError?: string;
}

/**
 * Computes authoritative order totals on the server.
 */
export function calculateOrderTotals(
  items: PricingLine[],
  couponCode?: string | null
): PricingResult {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity),
    0
  );

  let discount = 0;
  let appliedCoupon: string | null = null;
  let couponError: string | undefined;

  const normalizedCoupon = couponCode?.trim().toUpperCase();
  if (normalizedCoupon) {
    if (normalizedCoupon !== DEMO_COUPON_CODE) {
      couponError = `Mã giảm giá "${normalizedCoupon}" không hợp lệ.`;
    } else if (subtotal < COUPON_MIN_SUBTOTAL) {
      couponError = `Mã ${DEMO_COUPON_CODE} áp dụng cho đơn từ 500.000đ.`;
    } else {
      discount = Math.min(Math.round(subtotal * 0.1), COUPON_MAX_DISCOUNT);
      appliedCoupon = DEMO_COUPON_CODE;
    }
  }

  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;

  const total = Math.max(0, subtotal - discount + shippingFee);

  return {
    subtotal,
    discount,
    shippingFee,
    total,
    appliedCoupon,
    ...(couponError ? { couponError } : {}),
  };
}
