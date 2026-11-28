"use client";

import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import { useState } from "react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent(true);
    e.currentTarget.reset();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Hỗ trợ khách hàng
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          Liên hệ ShopBMC Badminton Store
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Thông tin Showroom (Demo)
          </h2>
          <div className="space-y-4 text-sm text-stone-600 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
              <span>123 Đường Cầu Lông, Quận 10, TP. Hồ Chí Minh</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
              <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                1900 6868
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
              <span>support@shopbmc.demo</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
              <span>08:30 – 21:00 (Thứ 2 – Chủ nhật)</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Gửi yêu cầu tư vấn chọn vợt / giày
          </h2>

          {sent && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Đã ghi nhận tin nhắn Demo! Đội ngũ tư vấn sẽ phản hồi sớm.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                placeholder="ban@example.com"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Nội dung cần tư vấn *
            </label>
            <textarea
              rows={4}
              required
              minLength={5}
              placeholder="Ví dụ: Mình chơi phong trào 1 năm, muốn tìm vợt 4U dễ chơi..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
          >
            Gửi liên hệ
          </button>
        </form>
      </div>
    </div>
  );
}
