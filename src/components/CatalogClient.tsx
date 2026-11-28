"use client";

import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CATEGORY_LABELS } from "@/lib/format";
import type { CategoryKey, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface CatalogClientProps {
  initialProducts: Product[];
  brands: string[];
  initialCategory: CategoryKey | "all";
  initialBrand: string;
  initialQuery: string;
  initialSort: string;
  initialPrice: string;
}

const PAGE_SIZE = 12;

export function CatalogClient({
  initialProducts,
  brands,
  initialCategory,
  initialBrand,
  initialQuery,
  initialSort,
  initialPrice,
}: CatalogClientProps) {
  const router = useRouter();
  const [category, setCategory] = useState<CategoryKey | "all">(initialCategory);
  const [brand, setBrand] = useState(initialBrand);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [priceRange, setPriceRange] = useState(initialPrice);
  const [page, setPage] = useState(1);

  function syncUrl(next: {
    category: string;
    brand: string;
    q: string;
    sort: string;
    price: string;
  }) {
    const sp = new URLSearchParams();
    if (next.category !== "all") sp.set("category", next.category);
    if (next.brand !== "all") sp.set("brand", next.brand);
    if (next.q.trim()) sp.set("q", next.q.trim());
    if (next.sort !== "default") sp.set("sort", next.sort);
    if (next.price !== "all") sp.set("price", next.price);
    const qs = sp.toString();
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
  }

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    let list = initialProducts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (brand !== "all" && p.brand.toLowerCase() !== brand.toLowerCase()) {
        return false;
      }
      if (priceRange === "under-1m" && p.price >= 1_000_000) return false;
      if (
        priceRange === "1m-3m" &&
        (p.price < 1_000_000 || p.price > 3_000_000)
      ) {
        return false;
      }
      if (priceRange === "over-3m" && p.price <= 3_000_000) return false;
      if (
        term &&
        !p.name.toLowerCase().includes(term) &&
        !p.brand.toLowerCase().includes(term) &&
        !p.description.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });

    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [initialProducts, category, brand, query, sort, priceRange]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function resetAll() {
    setCategory("all");
    setBrand("all");
    setQuery("");
    setSort("default");
    setPriceRange("all");
    setPage(1);
    router.replace("/products", { scroll: false });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(["all", "rackets", "shoes", "apparel", "accessories"] as const).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
                syncUrl({ category: cat, brand, q: query, sort, price: priceRange });
              }}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                category === cat
                  ? "bg-orange-600 text-white shadow-sm"
                  : "bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
              }`}
            >
              {cat === "all" ? "Tất cả sản phẩm" : CATEGORY_LABELS[cat]}
            </button>
          )
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div className="lg:col-span-2">
          <label
            htmlFor="catalog-search"
            className="block text-xs font-bold text-stone-500 dark:text-slate-400 mb-1"
          >
            Tìm theo tên hoặc hãng
          </label>
          <div className="flex items-center rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2">
            <Search className="w-4 h-4 text-stone-400 mr-2 shrink-0" />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => {
                const v = e.target.value;
                setQuery(v);
                setPage(1);
                syncUrl({ category, brand, q: v, sort, price: priceRange });
              }}
              placeholder="Ví dụ: Astrox, 65Z3, Halbertec..."
              className="w-full !bg-transparent !border-0 text-sm focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="catalog-brand"
            className="block text-xs font-bold text-stone-500 dark:text-slate-400 mb-1"
          >
            Thương hiệu
          </label>
          <select
            id="catalog-brand"
            value={brand}
            onChange={(e) => {
              const v = e.target.value;
              setBrand(v);
              setPage(1);
              syncUrl({ category, brand: v, q: query, sort, price: priceRange });
            }}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:outline-none"
          >
            <option value="all">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="catalog-price"
            className="block text-xs font-bold text-stone-500 dark:text-slate-400 mb-1"
          >
            Mức giá
          </label>
          <select
            id="catalog-price"
            value={priceRange}
            onChange={(e) => {
              const v = e.target.value;
              setPriceRange(v);
              setPage(1);
              syncUrl({ category, brand, q: query, sort, price: v });
            }}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:outline-none"
          >
            <option value="all">Tất cả mức giá</option>
            <option value="under-1m">Dưới 1.000.000đ</option>
            <option value="1m-3m">1.000.000đ – 3.000.000đ</option>
            <option value="over-3m">Trên 3.000.000đ</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="catalog-sort"
            className="block text-xs font-bold text-stone-500 dark:text-slate-400 mb-1"
          >
            Sắp xếp
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => {
              const v = e.target.value;
              setSort(v);
              syncUrl({ category, brand, q: query, sort: v, price: priceRange });
            }}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:outline-none"
          >
            <option value="default">Nổi bật nhất</option>
            <option value="price-asc">Giá tăng dần</option>
            <option value="price-desc">Giá giảm dần</option>
            <option value="rating">Đánh giá cao nhất</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-stone-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <SlidersHorizontal className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          Hiển thị{" "}
          <strong className="font-mono-num text-slate-900 dark:text-white">
            {filtered.length}
          </strong>{" "}
          sản phẩm
        </span>
        {(category !== "all" ||
          brand !== "all" ||
          query.trim() !== "" ||
          priceRange !== "all" ||
          sort !== "default") && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Xóa bộ lọc
          </button>
        )}
      </div>

      {pagedItems.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 px-4 text-center space-y-3">
          <p className="text-base font-bold text-slate-800 dark:text-white">
            Không tìm thấy sản phẩm phù hợp.
          </p>
          <p className="text-sm text-stone-500 dark:text-slate-400">
            Hãy thử đổi từ khóa hoặc đặt lại bộ lọc để xem toàn bộ 60 sản phẩm.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pagedItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setPage(num);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`font-mono-num h-9 w-9 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                safePage === num
                  ? "bg-slate-900 dark:bg-orange-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
