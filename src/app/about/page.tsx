import { Award, Layers, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-10">
      <div className="space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Giới thiệu ShopBMC
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Từ đồ án sinh viên đến hệ thống bán lẻ cầu lông chuẩn Full-Stack
        </h1>
        <p className="text-base text-stone-600 dark:text-slate-300 leading-relaxed">
          <strong>ShopBMC Badminton Store</strong> được tái thiết kế toàn diện từ
          website HTML tĩnh năm 2024 thành ứng dụng thương mại điện tử hiện đại,
          kết hợp kho 60 sản phẩm cầu lông thực tế cùng kiến trúc REST API và cơ
          sở dữ liệu Cloudflare D1.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {[
          {
            icon: ShieldCheck,
            title: "Phân phối chính hãng",
            desc: "Cung cấp sản phẩm từ Yonex, Victor, Li-Ning, Kamito, Kumpoo với thông số minh bạch.",
          },
          {
            icon: Wrench,
            title: "Đan vợt chuẩn thi đấu",
            desc: "Hỗ trợ căng cước máy điện tử 4 nút theo đúng mức cân (kg) yêu cầu trên từng đơn hàng.",
          },
          {
            icon: Layers,
            title: "Kiến trúc 2 phiên bản",
            desc: "Bao gồm cả phiên bản Vanilla HTML/CSS/JS tái cấu trúc trong legacy/ và bản Next.js Full-Stack.",
          },
          {
            icon: Award,
            title: "Trải nghiệm mua sắm khép kín",
            desc: "Tìm kiếm đa bộ lọc, giỏ hàng lưu phiên, mã ưu đãi BMC10, đặt hàng & tra cứu mã vận đơn.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-2"
          >
            <card.icon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {card.title}
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-slate-900 p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold">Sẵn sàng chọn trang bị mới?</h2>
          <p className="text-sm text-stone-300 mt-1">
            Khám phá 60+ mẫu vợt, giày, áo quần và phụ kiện cầu lông đang có sẵn.
          </p>
        </div>
        <Link
          href="/products"
          className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 shrink-0"
        >
          Xem danh mục sản phẩm
        </Link>
      </div>
    </div>
  );
}
