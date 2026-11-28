"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { formatVnd } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const {
    items,
    subtotal,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!drawerOpen) return null;

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPct = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={() => setDrawerOpen(false)}
      />

      <aside
        aria-label="Giỏ hàng"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white dark:bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Giỏ hàng của bạn
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Đóng giỏ hàng"
            className="rounded-lg p-1.5 text-stone-500 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950/60 px-5 py-3">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            {remainingForFreeShip === 0 ? (
              <span className="text-teal-700 dark:text-teal-400 font-semibold">
                Bạn đã đủ điều kiện miễn phí vận chuyển!
              </span>
            ) : (
              <>
                Mua thêm{" "}
                <strong className="font-mono-num text-orange-600 dark:text-orange-400">
                  {formatVnd(remainingForFreeShip)}
                </strong>{" "}
                để được miễn phí vận chuyển
              </>
            )}
          </p>
          <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-stone-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm text-stone-500 dark:text-slate-400">
                Chưa có sản phẩm nào trong giỏ hàng.
              </p>
              <Link
                href="/products"
                onClick={() => setDrawerOpen(false)}
                className="inline-block rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Khám phá sản phẩm
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.variant}`}
                className="flex gap-3.5 border-b border-stone-100 dark:border-slate-800 pb-4"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-20 w-20 rounded-xl bg-stone-100 dark:bg-white/95 p-1.5 object-contain shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setDrawerOpen(false)}
                    className="text-sm font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 line-clamp-2"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                    Phân loại: <span className="font-medium">{item.variant}</span>
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400">
                      {formatVnd(item.price)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() =>
                          updateQuantity(item.productId, item.variant, -1)
                        }
                        className="h-7 w-7 rounded-lg border border-stone-200 dark:border-slate-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-num w-6 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() =>
                          updateQuantity(item.productId, item.variant, 1)
                        }
                        className="h-7 w-7 rounded-lg border border-stone-200 dark:border-slate-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Xóa sản phẩm"
                        onClick={() => removeItem(item.productId, item.variant)}
                        className="ml-1 p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600 dark:text-slate-400">Tạm tính</span>
              <span className="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">
                {formatVnd(subtotal)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setDrawerOpen(false)}
              className="block w-full rounded-xl bg-orange-600 py-3 text-center text-sm font-bold text-white hover:bg-orange-700 transition-colors"
            >
              Tiến hành đặt hàng
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
