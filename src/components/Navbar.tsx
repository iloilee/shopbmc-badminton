"use client";

import { Menu, Search, ShoppingBag, ShieldCheck, PackageSearch, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "./CartProvider";

const NAV_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/products", label: "Sản phẩm" },
  { href: "/news", label: "Tin tức" },
  { href: "/about", label: "Giới thiệu" },
  { href: "/contact", label: "Liên hệ" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalQuantity, setDrawerOpen } = useCart();
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    setMobileOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="bg-slate-900 text-stone-200 text-xs py-1.5">
        <div className="mx-auto max-w-7xl px-4 flex items-center justify-between gap-4">
          <span className="truncate">
            Miễn phí vận chuyển đơn từ 2.000.000đ · Nhập mã{" "}
            <strong className="text-orange-400 font-mono-num">BMC10</strong> giảm 10%
          </span>
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <Link
              href="/orders"
              className="hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <PackageSearch className="w-3.5 h-3.5 text-teal-400" />
              Tra cứu đơn hàng
            </Link>
            <Link
              href="/admin"
              className="hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
              Quản trị
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/images/logo_bmc2.png"
            alt="ShopBMC Logo"
            className="h-10 w-auto object-contain"
          />
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-slate-900">
              Shop<span className="text-orange-600">BMC</span>
            </span>
            <span className="block text-[11px] font-medium text-teal-700">
              Badminton Pro Store
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Menu chính">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-orange-50 text-orange-700"
                    : "text-slate-700 hover:bg-stone-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-xs lg:max-w-sm items-center rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 focus-within:border-teal-600 focus-within:bg-white transition-colors"
        >
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm vợt, giày Yonex, Victor..."
            aria-label="Tìm kiếm sản phẩm"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-stone-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="text-stone-500 hover:text-orange-600 p-1 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            <span className="font-mono-num rounded-full bg-orange-600 px-2 py-0.5 text-xs font-bold text-white">
              {totalQuantity}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Mở menu"
            className="lg:hidden rounded-xl border border-stone-200 p-2 text-slate-700 hover:bg-stone-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-3 space-y-3">
          <form
            onSubmit={handleSearch}
            className="flex items-center rounded-xl border border-stone-200 bg-stone-50 px-3 py-2"
          >
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sản phẩm..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            <button type="submit" aria-label="Tìm" className="text-orange-600">
              <Search className="w-4 h-4" />
            </button>
          </form>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              ...NAV_LINKS,
              { href: "/orders", label: "Tra cứu đơn" },
              { href: "/admin", label: "Quản trị" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
