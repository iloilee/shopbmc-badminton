import { ArrowRight, Award, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { HeroSlider } from "@/components/HeroSlider";
import { ProductCard } from "@/components/ProductCard";
import { getStoreRepository } from "@/lib/store-context";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  {
    key: "rackets" as const,
    label: "Vợt Cầu Lông",
    desc: "Yonex, Victor, Li-Ning chính hãng",
    image: "/images/vot-cau-long-la-phu-kien-de-choi-cau-long.jpg",
  },
  {
    key: "shoes" as const,
    label: "Giày Cầu Lông",
    desc: "Êm ái, bám sân, chống lật cổ chân",
    image:
      "/images/z5439128163323_8252497ca3f2b955f735454de9b51ef4_e8a184013a3b40668b53c160cf1d4f6e_master.webp",
  },
  {
    key: "apparel" as const,
    label: "Áo Quần & Váy",
    desc: "Thoáng khí 4 chiều chuẩn thi đấu",
    image: "/images/the-first-xanh-ya.jpg",
  },
  {
    key: "accessories" as const,
    label: "Phụ Kiện",
    desc: "Ống cầu, quấn cán, xịt lạnh phục hồi",
    image: "/images/phu-kien-cau-long.jpg",
  },
];

const BRANDS = ["Yonex", "Victor", "Li-Ning", "Kamito", "Kumpoo", "Ligpro"];

export default async function HomePage() {
  const repo = getStoreRepository();
  const [counts, featuredResult] = await Promise.all([
    repo.getCategoryCounts(),
    repo.listProducts({ featured: true, limit: 8 }),
  ]);
  const featured = featuredResult.items;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-14">
      <HeroSlider />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: ShieldCheck,
            title: "100% Chính hãng",
            desc: "Tem bảo hành chuẩn nhà phân phối",
          },
          {
            icon: Award,
            title: "Đan vợt 4 nút",
            desc: "Máy đan điện tử chuẩn từng kg",
          },
          {
            icon: Truck,
            title: "Freeship từ 2 triệu",
            desc: "Giao nhanh toàn quốc 2–4 ngày",
          },
          {
            icon: RefreshCw,
            title: "Đổi trả 7 ngày",
            desc: "Hỗ trợ đổi size giày/áo miễn phí",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm"
          >
            <div className="rounded-xl bg-teal-50 dark:bg-teal-950/70 p-2.5 text-teal-700 dark:text-teal-400 shrink-0">
              <item.icon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Danh mục sản phẩm
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              Trang bị theo từng vị trí trên sân
            </h2>
          </div>
          <Link
            href="/products"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700"
          >
            Xem tất cả 60 sản phẩm
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.key}
              href={`/products?category=${cat.key}`}
              className="group relative h-72 overflow-hidden rounded-2xl bg-slate-900 shadow-md"
            >
              <img
                src={cat.image}
                alt={cat.label}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <span className="font-mono-num inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">
                  {counts[cat.key]} sản phẩm
                </span>
                <h3 className="mt-2 text-lg font-extrabold">{cat.label}</h3>
                <p className="text-xs text-stone-300 mt-0.5">{cat.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Lựa chọn hàng đầu
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              Sản phẩm nổi bật
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700"
          >
            Khám phá kho hàng
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Thương hiệu phân phối chính thức
            </h2>
            <p className="text-sm text-stone-500 dark:text-slate-400 mt-1">
              Chọn nhanh theo thương hiệu bạn yêu thích
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {BRANDS.map((brand) => (
              <Link
                key={brand}
                href={`/products?brand=${encodeURIComponent(brand)}`}
                className="rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 px-4 py-2 text-sm font-bold text-slate-800 dark:text-slate-100 hover:border-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/60 hover:text-orange-700 dark:hover:text-orange-400 transition-colors"
              >
                {brand}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
