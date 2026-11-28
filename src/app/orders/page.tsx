"use client";

import { PackageSearch, Search } from "lucide-react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";
import type { Order } from "@/lib/types";

const STEPS = [
  { step: 1, label: "Chờ xác nhận" },
  { step: 2, label: "Đã xác nhận" },
  { step: 3, label: "Đang giao hàng" },
  { step: 4, label: "Hoàn thành" },
];

function OrderLookupContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupOrder = useCallback(async (targetCode: string) => {
    const clean = targetCode.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || "Không tìm thấy đơn hàng.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      lookupOrder(initialCode);
    }
  }, [initialCode, lookupOrder]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    lookupOrder(codeInput);
  }

  const statusMeta = order ? ORDER_STATUS_META[order.status] : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="text-center space-y-2">
        <PackageSearch className="w-10 h-10 text-teal-700 dark:text-teal-400 mx-auto" />
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Tra cứu đơn hàng
        </h1>
        <p className="text-sm text-stone-500 dark:text-slate-400">
          Nhập mã đơn hàng (ví dụ{" "}
          <button
            type="button"
            onClick={() => {
              setCodeInput("BMC-202601");
              lookupOrder("BMC-202601");
            }}
            className="font-mono-num font-bold text-orange-600 dark:text-orange-400 underline cursor-pointer"
          >
            BMC-202601
          </button>{" "}
          hoặc{" "}
          <button
            type="button"
            onClick={() => {
              setCodeInput("BMC-202602");
              lookupOrder("BMC-202602");
            }}
            className="font-mono-num font-bold text-orange-600 dark:text-orange-400 underline cursor-pointer"
          >
            BMC-202602
          </button>
          ) để kiểm tra hành trình giao nhận.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-xl flex gap-2 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-sm"
      >
        <div className="flex flex-1 items-center px-3">
          <Search className="w-4 h-4 text-stone-400 mr-2" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Nhập mã đơn BMC-XXXXXX..."
            className="w-full !bg-transparent !border-0 text-sm font-mono-num uppercase focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
        >
          {loading ? "Đang tìm..." : "Tra cứu"}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 p-4 text-center text-sm font-medium text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {order && statusMeta && (
        <div className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-4">
            <div>
              <span className="text-xs font-bold uppercase text-stone-500 dark:text-slate-400">
                Mã đơn hàng
              </span>
              <h2 className="font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                {order.code}
              </h2>
            </div>
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          {order.status !== "cancelled" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEPS.map((s) => {
                const active = statusMeta.step >= s.step;
                return (
                  <div
                    key={s.step}
                    className={`rounded-xl border p-3 text-center text-xs font-bold ${
                      active
                        ? "border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                        : "border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 text-stone-400 dark:text-slate-500"
                    }`}
                  >
                    Bước {s.step}: {s.label}
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-stone-50 dark:bg-slate-950 rounded-2xl p-4">
            <div>
              <p className="text-stone-500 dark:text-slate-400">Người nhận</p>
              <p className="font-bold text-slate-900 dark:text-white">
                {order.customerName}
              </p>
            </div>
            <div>
              <p className="text-stone-500 dark:text-slate-400">
                Số điện thoại (đã che)
              </p>
              <p className="font-mono-num font-bold text-slate-900 dark:text-white">
                {order.phone}
              </p>
            </div>
            <div>
              <p className="text-stone-500 dark:text-slate-400">
                Địa chỉ giao hàng
              </p>
              <p className="font-medium text-slate-900 dark:text-slate-200">
                {order.address}
              </p>
            </div>
            <div>
              <p className="text-stone-500 dark:text-slate-400">Thanh toán</p>
              <p className="font-medium text-slate-900 dark:text-slate-200">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
            </div>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-slate-800">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center gap-3">
                <img
                  src={item.productImage}
                  alt={item.productName}
                  className="h-14 w-14 rounded-lg bg-stone-100 dark:bg-white/95 p-1 object-contain"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.productName}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    Phân loại: {item.variant} · SL: {item.quantity}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                  {formatVnd(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-200 dark:border-slate-800 pt-4 space-y-1.5 text-sm text-right">
            <p className="text-stone-600 dark:text-slate-400">
              Tạm tính:{" "}
              <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {formatVnd(order.subtotal)}
              </span>
            </p>
            {order.discount > 0 && (
              <p className="text-teal-700 dark:text-teal-400">
                Giảm giá ({order.couponCode}):{" "}
                <span className="font-mono-num font-semibold">
                  -{formatVnd(order.discount)}
                </span>
              </p>
            )}
            <p className="text-stone-600 dark:text-slate-400">
              Phí vận chuyển:{" "}
              <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {order.shippingFee === 0
                  ? "Miễn phí"
                  : formatVnd(order.shippingFee)}
              </span>
            </p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white pt-1">
              Tổng thanh toán:{" "}
              <span className="font-mono-num text-orange-600 dark:text-orange-400">
                {formatVnd(order.total)}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-stone-500">
          Đang tải công cụ tra cứu đơn hàng...
        </div>
      }
    >
      <OrderLookupContent />
    </Suspense>
  );
}
