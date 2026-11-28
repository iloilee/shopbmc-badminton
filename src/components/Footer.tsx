import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-slate-950 text-stone-300 mt-16 border-t border-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-1 space-y-3">
          <div className="flex items-center gap-2">
            <img
              src="/images/logo_bmc2.png"
              alt="ShopBMC"
              className="h-9 w-auto object-contain bg-white rounded-md px-1.5 py-0.5"
            />
            <span className="text-lg font-extrabold text-white">
              Shop<span className="text-orange-500">BMC</span>
            </span>
          </div>
          <p className="text-sm text-stone-400 leading-relaxed">
            Cửa hàng dụng cụ cầu lông chính hãng. Dự án Portfolio Full-Stack xây
            dựng bằng Next.js, TypeScript, Tailwind CSS và SQLite.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
            Danh mục sản phẩm
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/products?category=rackets" className="hover:text-orange-400">
                Vợt cầu lông
              </Link>
            </li>
            <li>
              <Link href="/products?category=shoes" className="hover:text-orange-400">
                Giày cầu lông
              </Link>
            </li>
            <li>
              <Link href="/products?category=apparel" className="hover:text-orange-400">
                Áo quần & Váy cầu lông
              </Link>
            </li>
            <li>
              <Link href="/products?category=accessories" className="hover:text-orange-400">
                Phụ kiện thi đấu
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
            Hỗ trợ & Hệ thống
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/orders" className="hover:text-orange-400">
                Tra cứu đơn hàng
              </Link>
            </li>
            <li>
              <Link href="/news" className="hover:text-orange-400">
                Cẩm nang chọn vợt & giày
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-orange-400">
                Giới thiệu cửa hàng
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-orange-400">
                Bảng điều khiển Admin
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
            Showroom Demo
          </h3>
          <ul className="space-y-2 text-sm text-stone-400">
            <li>123 Đường Cầu Lông, Quận 10, TP. HCM</li>
            <li>Hotline Demo: 1900 6868</li>
            <li>Email Demo: support@shopbmc.demo</li>
            <li>Giờ mở cửa: 08:30 – 21:00 hằng ngày</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© 2026 ShopBMC Badminton Store — Full-Stack Portfolio Project</span>
          <span>Phiên bản Demo Portfolio (dữ liệu cửa hàng minh họa)</span>
        </div>
      </div>
    </footer>
  );
}
