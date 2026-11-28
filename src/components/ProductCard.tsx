"use client";

import { ShoppingCart, Star } from "lucide-react";
import Link from "next/link";
import { CATEGORY_LABELS, formatVnd } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : null;

  return (
    <article className="group flex flex-col rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 dark:hover:border-orange-500/70 hover:shadow-md">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-square w-full overflow-hidden rounded-xl bg-stone-100 dark:bg-white/95 p-3"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
        {product.badge && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
            {product.badge}
          </span>
        )}
        {discountPct && (
          <span className="font-mono-num absolute top-2.5 right-2.5 rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {product.brand}
          </span>
          <span className="inline-flex items-center gap-1 text-stone-500 dark:text-slate-400 font-mono-num">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 text-sm font-bold text-slate-900 dark:text-white line-clamp-2 min-h-[2.5rem] hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
        >
          {product.name}
        </Link>

        <span className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">
          {CATEGORY_LABELS[product.category]} · Còn {product.stock}
        </span>

        <div className="mt-auto pt-3 flex items-baseline gap-2">
          <span className="font-mono-num text-base font-extrabold text-orange-600 dark:text-orange-400">
            {formatVnd(product.price)}
          </span>
          {product.originalPrice && (
            <span className="font-mono-num text-xs text-stone-400 dark:text-slate-500 line-through">
              {formatVnd(product.originalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => addToCart(product)}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:bg-stone-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          {product.stock > 0 ? "Thêm vào giỏ" : "Hết hàng"}
        </button>
      </div>
    </article>
  );
}
