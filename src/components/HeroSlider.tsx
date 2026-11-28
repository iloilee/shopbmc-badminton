"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const SLIDES = [
  {
    src: "/images/01-huyen-thoai-nguyen-tien-minh-1696592877730288972685.webp",
    tag: "Bộ sưu tập 2026",
    title: "Trang bị cầu lông chuẩn thi đấu",
    subtitle:
      "60+ mẫu vợt, giày, trang phục và phụ kiện chính hãng Yonex, Victor, Li-Ning.",
    ctaHref: "/products?category=rackets",
    ctaLabel: "Khám phá Vợt cầu lông",
  },
  {
    src: "/images/1000z-launch-website-banner_1695177885.webp",
    tag: "Tốc độ & Chính xác",
    title: "Dòng vợt phản tạt thế hệ mới",
    subtitle:
      "Trải nghiệm công nghệ khung khí động học và đũa carbon siêu đàn hồi.",
    ctaHref: "/products?brand=Yonex",
    ctaLabel: "Xem sản phẩm Yonex",
  },
  {
    src: "/images/tl2.jpg",
    tag: "Ưu đãi đơn hàng",
    title: "Nhập mã BMC10 — Giảm ngay 10%",
    subtitle:
      "Áp dụng cho đơn từ 500.000đ và miễn phí vận chuyển toàn quốc từ 2.000.000đ.",
    ctaHref: "/products",
    ctaLabel: "Mua sắm ngay",
  },
];

export function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[index];

  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-900 shadow-lg">
      <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full">
        {SLIDES.map((slide, i) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.title}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              i === index ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent" />

        <div className="relative z-10 flex h-full max-w-2xl flex-col justify-center px-6 sm:px-12 text-white">
          <span className="inline-flex w-fit rounded-full bg-orange-600/90 px-3 py-1 text-xs font-bold uppercase tracking-wider">
            {current.tag}
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
            {current.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-200 max-w-lg">
            {current.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={current.ctaHref}
              className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 transition-colors"
            >
              {current.ctaLabel}
            </Link>
            <Link
              href="/orders"
              className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/20 transition-colors"
            >
              Tra cứu đơn hàng
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
          }
          aria-label="Banner trước"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 rounded-full bg-slate-900/60 p-2 text-white hover:bg-slate-900 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
          aria-label="Banner sau"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 rounded-full bg-slate-900/60 p-2 text-white hover:bg-slate-900 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              aria-label={`Chọn banner ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === index ? "w-7 bg-orange-500" : "w-2 bg-white/50"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
