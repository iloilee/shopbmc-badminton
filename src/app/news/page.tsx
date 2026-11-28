import Link from "next/link";

const ARTICLES = [
  {
    tag: "Hướng dẫn chọn vợt",
    title: "So sánh thông số 3U và 4U: Nên chọn trọng lượng nào?",
    summary:
      "Vợt 4U (80–84g) mang lại tốc độ xoay trở nhanh khi đánh đôi và phản tạt lưới. Vợt 3U (85–89g) đầm đầu hơn, phù hợp người chơi có lực cổ tay tốt và đánh đơn cuối sân.",
    href: "/products?category=rackets",
    cta: "Xem các mẫu vợt",
  },
  {
    tag: "Công nghệ vợt Yonex",
    title: "Phân biệt 3 dòng chủ lực: Astrox, Nanoflare và Arcsaber",
    summary:
      "Astrox thiên công với thiết kế nặng đầu; Nanoflare nhẹ đầu tối ưu tốc độ vung vợt; Arcsaber giữ cân bằng cho lối chơi điều cầu và kiểm soát nhịp độ trận đấu.",
    href: "/products?brand=Yonex",
    cta: "Xem sản phẩm Yonex",
  },
  {
    tag: "Bảo vệ chấn thương",
    title: "3 tiêu chí chọn giày cầu lông tránh lật cổ chân",
    summary:
      "Chú ý phần đệm giảm chấn ở gót, thanh carbon chống xoắn giữa đế và form mũi giày (Wide cho bàn chân bè) để giảm áp lực khi di chuyển ngang liên tục.",
    href: "/products?category=shoes",
    cta: "Xem giày cầu lông",
  },
  {
    tag: "Bảo quản phụ kiện",
    title: "Bao lâu nên thay quấn cán và kiểm tra độ chùng cước?",
    summary:
      "Quấn cán vải hoặc cao su nên được thay sau 4–6 buổi chơi để đảm bảo độ bám. Cước đan nên kiểm tra mỗi 4–8 tuần để giữ độ nảy ổn định trên mặt vợt.",
    href: "/products?category=accessories",
    cta: "Xem phụ kiện cầu lông",
  },
];

export default function NewsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Kiến thức cầu lông
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          Tin tức & Cẩm nang chọn trang bị
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ARTICLES.map((art) => (
          <article
            key={art.title}
            className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between space-y-4"
          >
            <div>
              <span className="inline-block rounded-full bg-orange-50 dark:bg-orange-950/60 px-3 py-1 text-xs font-bold text-orange-700 dark:text-orange-300">
                {art.tag}
              </span>
              <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                {art.title}
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                {art.summary}
              </p>
            </div>
            <Link
              href={art.href}
              className="text-sm font-bold text-teal-700 dark:text-teal-400 hover:text-orange-600 dark:hover:text-orange-400"
            >
              {art.cta} →
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
