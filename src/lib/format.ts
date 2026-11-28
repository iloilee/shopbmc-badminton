import type { CategoryKey, OrderStatus, PaymentMethod } from "./types";

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))}đ`;
}

export function maskPhone(phone: string): string {
  const digits = phone.trim();
  if (digits.length < 7) return "***";
  const prefix = digits.slice(0, 3);
  const suffix = digits.slice(-4);
  return `${prefix}***${suffix}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  rackets: "Vợt cầu lông",
  shoes: "Giày cầu lông",
  apparel: "Áo quần cầu lông",
  accessories: "Phụ kiện cầu lông",
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; step: number }
> = {
  pending: {
    label: "Chờ xác nhận",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    step: 1,
  },
  confirmed: {
    label: "Đã xác nhận",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    step: 2,
  },
  shipping: {
    label: "Đang giao hàng",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    step: 3,
  },
  delivered: {
    label: "Đã giao thành công",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    step: 4,
  },
  cancelled: {
    label: "Đã hủy",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    step: 0,
  },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Thanh toán khi nhận hàng (COD)",
  bank_transfer: "Chuyển khoản ngân hàng (Demo)",
};
