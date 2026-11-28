"use client";

import { CheckCircle2, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORY_LABELS, formatVnd } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";

export function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants[0] || "Tiêu chuẩn"
  );
  const [quantity, setQuantity] = useState(1);

  function handleBuyNow() {
    addToCart(product, selectedVariant, quantity);
    router.push("/checkout");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="aspect-square w-full rounded-2xl bg-stone-100 dark:bg-white/95 p-6 flex items-center justify-center">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span className="rounded-full bg-teal-50 dark:bg-teal-950/70 px-3 py-1 text-teal-800 dark:text-teal-300">
              {product.brand}
            </span>
            <span className="rounded-full bg-stone-100 dark:bg-slate-800 px-3 py-1 text-stone-700 dark:text-slate-300">
              {CATEGORY_LABELS[product.category]}
            </span>
            {product.badge && (
              <span className="rounded-full bg-orange-600 px-3 py-1 text-white">
                {product.badge}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-mono-num text-3xl font-extrabold text-orange-600 dark:text-orange-400">
              {formatVnd(product.price)}
            </span>
            {product.originalPrice && (
              <span className="font-mono-num text-base text-stone-400 dark:text-slate-500 line-through">
                {formatVnd(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 dark:text-teal-400">
            <CheckCircle2 className="w-4 h-4" />
            {product.stock > 0
              ? `Còn ${product.stock} sản phẩm sẵn sàng giao`
              : "Tạm hết hàng"}
          </p>
        </div>

        <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed">
          {product.description}
        </p>

        <div className="space-y-3 border-t border-stone-200 dark:border-slate-800 pt-5">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-2">
              Chọn phân loại / kích cỡ
            </span>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={`rounded-xl border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                    selectedVariant === variant
                      ? "border-orange-600 bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300"
                      : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {variant}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
              <button
                type="button"
                aria-label="Giảm số lượng"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-num w-10 text-center text-sm font-bold">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                onClick={() =>
                  setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                }
                className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, selectedVariant, quantity)}
              className="inline-flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:bg-stone-300 dark:disabled:bg-slate-700 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Thêm vào giỏ hàng
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="inline-flex flex-1 min-w-[160px] items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 disabled:bg-stone-300 dark:disabled:bg-slate-700 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              Mua ngay
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Thông số kỹ thuật
          </h2>
          <dl className="divide-y divide-stone-100 dark:divide-slate-800 text-sm">
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k} className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500 dark:text-slate-400">{k}</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 text-right">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
