"use client";

import { CheckCircle2, ShoppingBag, Tag } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatVnd } from "@/lib/format";
import { calculateOrderTotals } from "@/lib/pricing";
import type { Order, PaymentMethod } from "@/lib/types";

export default function CheckoutPage() {
  const { items, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const pricing = useMemo(
    () =>
      calculateOrderTotals(
        items.map((i) => ({ unitPrice: i.price, quantity: i.quantity })),
        appliedCoupon
      ),
    [items, appliedCoupon]
  );

  function handleApplyCoupon() {
    setAppliedCoupon(couponInput.trim().toUpperCase());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          email,
          address,
          paymentMethod,
          couponCode: appliedCoupon,
          note,
          items: items.map((i) => ({
            productId: i.productId,
            variant: i.variant,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể đặt hàng.");
      } else {
        setCreatedOrder(data.order);
        clearCart();
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/70 bg-white dark:bg-slate-900 p-8 shadow-sm text-center space-y-4">
          <CheckCircle2 className="w-14 h-14 text-teal-600 dark:text-teal-400 mx-auto" />
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Đặt hàng thành công!
          </h1>
          <p className="text-sm text-stone-600 dark:text-slate-300">
            Đơn hàng của bạn đã được lưu vào hệ thống. Lưu lại mã vận đơn bên
            dưới để tra cứu trạng thái:
          </p>
          <div className="font-mono-num inline-block rounded-2xl bg-stone-100 dark:bg-slate-800 px-6 py-3 text-2xl font-extrabold text-orange-600 dark:text-orange-400 border border-stone-200 dark:border-slate-700">
            {createdOrder.code}
          </div>
          <div className="text-sm text-stone-600 dark:text-slate-300">
            Tổng thanh toán:{" "}
            <strong className="font-mono-num text-slate-900 dark:text-white">
              {formatVnd(createdOrder.total)}
            </strong>
          </div>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link
              href={`/orders?code=${encodeURIComponent(createdOrder.code)}`}
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
            >
              Tra cứu đơn hàng này
            </Link>
            <Link
              href="/products"
              className="rounded-xl border border-stone-200 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-stone-300 dark:text-slate-600 mx-auto" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Giỏ hàng đang trống
        </h1>
        <p className="text-sm text-stone-500 dark:text-slate-400">
          Hãy chọn thêm sản phẩm cầu lông trước khi tiến hành thanh toán.
        </p>
        <Link
          href="/products"
          className="inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
        >
          Xem danh mục sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-6">
        Thanh toán đơn hàng
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Thông tin người nhận
          </h2>

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-sm font-medium text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                Số điện thoại *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Email (không bắt buộc)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="khachhang@example.com"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Địa chỉ giao hàng *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, tên đường, quận/huyện, tỉnh/thành phố"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Ghi chú (ví dụ mức căng cước, giờ nhận hàng)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Đan cước BG65 Ti 10.5kg..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-2">
              Phương thức thanh toán
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: "cod" as const, title: "Thanh toán khi nhận (COD)" },
                {
                  id: "bank_transfer" as const,
                  title: "Chuyển khoản ngân hàng (Demo)",
                },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-sm font-semibold cursor-pointer ${
                    paymentMethod === m.id
                      ? "border-orange-600 bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300"
                      : "border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                  />
                  {m.title}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white hover:bg-orange-700 disabled:bg-stone-400 cursor-pointer transition-colors"
          >
            {submitting
              ? "Đang xử lý đơn hàng..."
              : `Xác nhận đặt hàng (${formatVnd(pricing.total)})`}
          </button>
        </form>

        <aside className="lg:col-span-5 rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Tóm tắt đơn hàng ({items.length} dòng)
          </h2>

          <div className="divide-y divide-stone-100 dark:divide-slate-800 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.variant}`}
                className="py-3 flex items-center gap-3"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-14 w-14 rounded-lg bg-stone-100 dark:bg-white/95 p-1 object-contain"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {item.variant} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                  {formatVnd(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-200 dark:border-slate-800 pt-4 space-y-2">
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300">
              Mã giảm giá (Thử nhập <code className="text-orange-600 dark:text-orange-400">BMC10</code>)
            </label>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3">
                <Tag className="w-4 h-4 text-stone-400 mr-2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="BMC10"
                  className="w-full !bg-transparent !border-0 py-2 text-sm uppercase focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="rounded-xl bg-slate-900 dark:bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 dark:hover:bg-teal-600 cursor-pointer"
              >
                Áp dụng
              </button>
            </div>
            {pricing.couponError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {pricing.couponError}
              </p>
            )}
            {pricing.appliedCoupon && (
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                Đã áp dụng mã {pricing.appliedCoupon} (-10%, tối đa 500.000đ)
              </p>
            )}
          </div>

          <div className="border-t border-stone-200 dark:border-slate-800 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600 dark:text-slate-400">
              <span>Tạm tính</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {formatVnd(pricing.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-stone-600 dark:text-slate-400">
              <span>Giảm giá</span>
              <span className="font-mono-num font-semibold text-teal-700 dark:text-teal-400">
                -{formatVnd(pricing.discount)}
              </span>
            </div>
            <div className="flex justify-between text-stone-600 dark:text-slate-400">
              <span>Phí vận chuyển</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {pricing.shippingFee === 0
                  ? "Miễn phí"
                  : formatVnd(pricing.shippingFee)}
              </span>
            </div>
            <div className="border-t border-stone-200 dark:border-slate-800 pt-3 flex justify-between text-base font-extrabold text-slate-900 dark:text-white">
              <span>Tổng cộng</span>
              <span className="font-mono-num text-xl text-orange-600 dark:text-orange-400">
                {formatVnd(pricing.total)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
