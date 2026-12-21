# ShopBMC — Badminton E-Commerce Store (Portfolio Edition)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-shopbmc.anubis.id.vn-0284c7?style=for-the-badge)](https://shopbmc.anubis.id.vn)
[![Next.js 15](https://img.shields.io/badge/Next.js-15%20(vinext)-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Portfolio](https://img.shields.io/badge/Portfolio-iloilee.xyz-0f172a?style=for-the-badge)](https://iloilee.xyz)

[🇻🇳 Tiếng Việt](#tiếng-việt) · [🇬🇧 English](#english)

---

## Tiếng Việt

**ShopBMC** là cửa hàng cầu lông full-stack được tái xây dựng hoàn chỉnh từ dự án web đầu tay năm 2024 (HTML/CSS thuần — vẫn được lưu bản refactor gọn trong `legacy/`) lên kiến trúc **Next.js 15 (`vinext`), TypeScript, Tailwind CSS & Cloudflare Workers + D1**.

- **Bản chạy thử (Live Demo):** https://shopbmc.anubis.id.vn
- **Portfolio:** https://iloilee.xyz

### ✨ Tính năng nổi bật
- **Danh mục 60 sản phẩm trên Cloudflare D1:** Tab phân loại, lọc theo thương hiệu/khoảng giá và tìm kiếm tức thì.
- **Giỏ hàng & Thanh toán:** Giao diện Sáng/Tối, mã giảm giá (ví dụ `BMC10`), lưu giỏ hàng và kiểm tra tồn kho khi đặt hàng.
- **Admin Dashboard & API chuẩn hóa:** Tích hợp bảng quản trị, REST API kiểm định dữ liệu bằng **Zod** và bộ test tự động **Vitest**.

### 🛠 Công nghệ & Chạy thử
- **Stack:** Next.js 15 (`vinext`) · React · TypeScript · Tailwind CSS · Cloudflare Workers & D1 · Zod · Vitest
```bash
npm install
npm test        # Chạy bộ test Vitest (security, validation, auth)
npm run dev     # Khởi chạy dev server local
```

> **Lưu ý:** Thư mục `legacy/` lưu phiên bản Vanilla HTML/CSS/JS gốc để đối chiếu quá trình nâng cấp kiến trúc.

---

## English

A full-stack badminton equipment storefront rebuilt from a 2024 university HTML/CSS project into a production-deployed **Next.js 15 (`vinext`) + TypeScript + Tailwind CSS + Cloudflare D1** application on **Cloudflare Workers**, while preserving the refactored Vanilla HTML/CSS/JS version in `legacy/`.

- **Live Demo:** https://shopbmc.anubis.id.vn
- **Portfolio:** https://iloilee.xyz

### ✨ Key Features
- **60-Item D1 Catalog:** Category tabs, brand/price range filters, and instant live search.
- **Checkout & Orders:** Dark/Light theme, promo code support (`BMC10`), persistent cart, and stock-tracked order processing.
- **Admin & Tested APIs:** Built-in Admin Dashboard, Zod-validated REST APIs, and **Vitest** automated test suite.

### 🛠 Tech Stack & Quick Start
- **Stack:** Next.js 15 (`vinext`) · React · TypeScript · Tailwind CSS · Cloudflare Workers & D1 · Zod · Vitest
```bash
npm install
npm test        # Run Vitest test suite
npm run dev     # Start local dev server
```

> **Note:** `legacy/` preserves the original Vanilla HTML/CSS/JS implementation for before/after architectural comparison.

---

Part of [iloilee.xyz](https://iloilee.xyz) portfolio · Developed by **Le Huu Loi (iloilee)**
