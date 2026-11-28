"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  CATEGORY_LABELS,
  formatVnd,
  ORDER_STATUS_META,
} from "@/lib/format";
import type {
  AdminStats,
  CategoryKey,
  Order,
  OrderStatus,
  Product,
} from "@/lib/types";

interface ProductFormState {
  id: number | null;
  name: string;
  brand: string;
  category: CategoryKey;
  price: string;
  stock: string;
  image: string;
  badge: string;
  variantsText: string;
  description: string;
  featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  name: "",
  brand: "Yonex",
  category: "rackets",
  price: "1500000",
  stock: "15",
  image: "/images/vot-cau-long-yonex-nanoflare-700-pro-chinh-hang_1727042472.webp",
  badge: "",
  variantsText: "3U G5, 4U G5",
  description: "Sản phẩm cầu lông chính hãng được bổ sung từ bảng quản trị.",
  featured: false,
};

function getPasswordStrength(pw: string): {
  label: string;
  pct: number;
  barClass: string;
} {
  if (!pw) return { label: "", pct: 0, barClass: "bg-stone-200" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: "Yếu", pct: 33, barClass: "bg-rose-500" };
  if (score <= 3)
    return { label: "Trung bình", pct: 66, barClass: "bg-amber-500" };
  return { label: "Mạnh", pct: 100, barClass: "bg-teal-600" };
}

function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
}: {
  value: string;
  onChange: (val: string) => void;
  autoComplete: string;
  placeholder?: string;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 pr-10 text-sm focus:border-teal-600 focus:outline-none"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-slate-700 p-1 cursor-pointer"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function AdminDashboard() {
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [adminUser, setAdminUser] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<"products" | "orders">("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmNewPw, setConfirmNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [pwBusy, setPwBusy] = useState(false);

  const loadAdminData = useCallback(async () => {
    const [prodRes, ordRes] = await Promise.all([
      fetch("/api/products?limit=100"),
      fetch("/api/orders"),
    ]);
    if (prodRes.ok) {
      const pData = await prodRes.json();
      setProducts(pData.items || []);
    }
    if (ordRes.ok) {
      const oData = await ordRes.json();
      setOrders(oData.orders || []);
      setStats(oData.stats || null);
    }
  }, []);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/admin/me");
        if (res.ok) {
          const data = await res.json();
          setNeedsSetup(Boolean(data.needsSetup));
          if (data.authenticated && data.username) {
            setAdminUser(data.username);
            await loadAdminData();
          }
        }
      } finally {
        setChecking(false);
      }
    }
    checkSession();
  }, [loadAdminData]);

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (password !== confirmPassword) {
      setAuthError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Không thể khởi tạo tài khoản quản trị.");
        return;
      }
      setNeedsSetup(false);
      setAdminUser(data.username);
      setPassword("");
      setConfirmPassword("");
      await loadAdminData();
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Đăng nhập thất bại.");
        return;
      }
      setAdminUser(data.username);
      setPassword("");
      await loadAdminData();
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout(allDevices = false) {
    await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allDevices }),
    });
    setAdminUser(null);
    setOrders([]);
    setStats(null);
    setPwOpen(false);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== confirmNewPw) {
      setPwMsg({ type: "err", text: "Mật khẩu mới xác nhận không khớp." });
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: "err", text: data.error || "Không thể đổi mật khẩu." });
        return;
      }
      setCurrentPw("");
      setNewPw("");
      setConfirmNewPw("");
      setPwMsg({
        type: "ok",
        text: "Đã đổi mật khẩu và làm mới phiên bảo mật trên tất cả thiết bị.",
      });
    } finally {
      setPwBusy(false);
    }
  }

  function openEdit(p: Product) {
    setFormError(null);
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: String(p.price),
      stock: String(p.stock),
      image: p.image,
      badge: p.badge || "",
      variantsText: p.variants.join(", "),
      description: p.description,
      featured: p.featured,
    });
    setFormOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        brand: form.brand,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        image: form.image,
        badge: form.badge.trim() || null,
        variants: form.variantsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        specs: { "Thương hiệu": form.brand },
        description: form.description,
        featured: form.featured,
      };

      const url = form.id ? `/api/products/${form.id}` : "/api/products";
      const method = form.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Không thể lưu sản phẩm.");
      } else {
        setFormOpen(false);
        await loadAdminData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(id: number, name: string) {
    if (!window.confirm(`Xác nhận xóa "${name}" khỏi kho hàng?`)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAdminData();
    }
  }

  async function handleOrderStatusChange(code: string, status: OrderStatus) {
    const res = await fetch(`/api/orders/${encodeURIComponent(code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAdminData();
    }
  }

  if (checking) {
    return (
      <div className="py-16 text-center text-sm text-stone-500 dark:text-slate-400">
        Đang kiểm tra trạng thái quản trị...
      </div>
    );
  }

  if (!adminUser && needsSetup) {
    const strength = getPasswordStrength(password);
    return (
      <div className="mx-auto max-w-md py-12">
        <form
          onSubmit={handleSetup}
          className="rounded-3xl border border-teal-200 dark:border-teal-900/70 bg-white dark:bg-slate-900 p-8 shadow-sm space-y-5"
        >
          <div className="text-center space-y-2">
            <KeyRound className="w-10 h-10 text-teal-700 dark:text-teal-400 mx-auto" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Khởi tạo Quản trị viên
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
              Thiết lập tài khoản Admin duy nhất bằng email hoặc tên đăng nhập.
              Sau khi tạo xong, cổng khởi tạo sẽ khóa vĩnh viễn.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Email hoặc tên đăng nhập *
            </label>
            <input
              type="text"
              required
              minLength={3}
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Ví dụ: tenban@gmail.com hoặc admin"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300">
              Mật khẩu (tối thiểu 8 ký tự, hỗ trợ cụm mật khẩu) *
            </label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={8}
            />
            {password.length > 0 && (
              <div className="space-y-1 pt-0.5">
                <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${strength.barClass}`}
                    style={{ width: `${strength.pct}%` }}
                  />
                </div>
                <p className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                  Độ mạnh:{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {strength.label}
                  </strong>
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Xác nhận mật khẩu *
            </label>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              minLength={8}
            />
          </div>

          <button
            type="submit"
            disabled={authBusy}
            className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:bg-stone-400 cursor-pointer"
          >
            {authBusy ? "Đang khởi tạo..." : "Tạo tài khoản Quản trị & Đăng nhập"}
          </button>
        </form>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="mx-auto max-w-md py-12">
        <form
          onSubmit={handleLogin}
          className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm space-y-5"
        >
          <div className="text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-orange-600 dark:text-orange-400 mx-auto" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Đăng nhập Quản trị
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Phiên bảo mật máy chủ (tự hết hạn sau 30 phút không hoạt động).
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Email hoặc tên đăng nhập
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="tenban@gmail.com"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Mật khẩu
            </label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={authBusy}
            className="w-full rounded-xl bg-slate-900 dark:bg-orange-600 py-3 text-sm font-bold text-white hover:bg-teal-700 dark:hover:bg-orange-700 disabled:bg-stone-400 cursor-pointer"
          >
            {authBusy ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>
      </div>
    );
  }

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase())
  );
  const newPwStrength = getPasswordStrength(newPw);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Admin Portal · {adminUser}
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Quản lý Cửa hàng & Đơn hàng
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPwMsg(null);
              setPwOpen((o) => !o);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Đổi mật khẩu
          </button>
          <button
            type="button"
            onClick={() => handleLogout(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
          <button
            type="button"
            onClick={() => handleLogout(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer"
          >
            Đăng xuất mọi thiết bị
          </button>
        </div>
      </div>

      {pwOpen && (
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4 max-w-xl"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Đổi mật khẩu quản trị viên
          </h2>
          {pwMsg && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                pwMsg.type === "ok"
                  ? "border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200"
                  : "border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200"
              }`}
            >
              {pwMsg.type === "ok" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {pwMsg.text}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Mật khẩu hiện tại *
            </label>
            <PasswordInput
              value={currentPw}
              onChange={setCurrentPw}
              autoComplete="current-password"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300">
              Mật khẩu mới (tối thiểu 8 ký tự) *
            </label>
            <PasswordInput
              value={newPw}
              onChange={setNewPw}
              autoComplete="new-password"
              minLength={8}
            />
            {newPw.length > 0 && (
              <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden mt-1">
                <div
                  className={`h-full transition-all duration-200 ${newPwStrength.barClass}`}
                  style={{ width: `${newPwStrength.pct}%` }}
                />
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
              Xác nhận mật khẩu mới *
            </label>
            <PasswordInput
              value={confirmNewPw}
              onChange={setConfirmNewPw}
              autoComplete="new-password"
              minLength={8}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setPwOpen(false)}
              className="rounded-xl border border-stone-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={pwBusy}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
            >
              {pwBusy ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
            </button>
          </div>
        </form>
      )}

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
              Doanh thu (trừ đơn hủy)
            </span>
            <p className="font-mono-num mt-2 text-2xl font-extrabold text-orange-600 dark:text-orange-400">
              {formatVnd(stats.totalRevenue)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
              Tổng đơn hàng
            </span>
            <p className="font-mono-num mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.totalOrders}{" "}
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                ({stats.pendingOrders} chờ xác nhận)
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <span className="text-xs font-bold text-stone-500 dark:text-slate-400">
              Sản phẩm trong D1
            </span>
            <p className="font-mono-num mt-2 text-2xl font-extrabold text-teal-700 dark:text-teal-400">
              {stats.totalProducts}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <span className="text-xs font-bold text-stone-500 dark:text-slate-400 inline-flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Sắp hết hàng (≤ 10)
            </span>
            <p className="font-mono-num mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.lowStockCount}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-stone-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold cursor-pointer ${
            tab === "products"
              ? "bg-slate-900 dark:bg-orange-600 text-white"
              : "bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          }`}
        >
          <Package className="w-4 h-4" />
          Sản phẩm ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold cursor-pointer ${
            tab === "orders"
              ? "bg-slate-900 dark:bg-orange-600 text-white"
              : "bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          Đơn hàng ({orders.length})
        </button>
      </div>

      {tab === "products" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Lọc sản phẩm theo tên hoặc hãng..."
              className="w-full sm:w-80 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setForm(EMPTY_FORM);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm sản phẩm mới
            </button>
          </div>

          {formOpen && (
            <form
              onSubmit={handleSaveProduct}
              className="rounded-2xl border border-orange-200 dark:border-orange-900/70 bg-white dark:bg-slate-900 p-6 shadow-md space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {form.id ? `Chỉnh sửa sản phẩm #${form.id}` : "Thêm sản phẩm mới"}
              </h2>
              {formError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Thương hiệu *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Danh mục
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as CategoryKey })
                    }
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Tồn kho *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Đường dẫn ảnh (/images/...) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                    Phân loại (cách nhau dấu phẩy)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.variantsText}
                    onChange={(e) =>
                      setForm({ ...form, variantsText: e.target.value })
                    }
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-1">
                  Mô tả sản phẩm *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                  />
                  Hiển thị ở mục Sản phẩm nổi bật
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="rounded-xl border border-stone-200 dark:border-slate-700 px-4 py-2 text-sm font-bold cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {saving ? "Đang lưu..." : "Lưu vào D1"}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 dark:bg-slate-950 text-xs uppercase text-stone-500 dark:text-slate-400 border-b border-stone-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Giá bán</th>
                  <th className="px-4 py-3">Kho</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70 dark:hover:bg-slate-800/60">
                    <td className="px-4 py-3 flex items-center gap-3">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg bg-stone-100 dark:bg-white/95 p-1 object-contain shrink-0"
                      />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="text-xs text-teal-700 dark:text-teal-400 font-semibold">
                          {p.brand}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-slate-300">
                      {CATEGORY_LABELS[p.category]}
                    </td>
                    <td className="px-4 py-3 font-mono-num font-bold text-orange-600 dark:text-orange-400">
                      {formatVnd(p.price)}
                    </td>
                    <td className="px-4 py-3 font-mono-num">{p.stock}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Sửa ${p.name}`}
                        className="inline-flex items-center rounded-lg border border-stone-200 dark:border-slate-700 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        aria-label={`Xóa ${p.name}`}
                        className="inline-flex items-center rounded-lg border border-rose-200 dark:border-rose-900/70 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 dark:bg-slate-950 text-xs uppercase text-stone-500 dark:text-slate-400 border-b border-stone-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-stone-50/70 dark:hover:bg-slate-800/60">
                  <td className="px-4 py-3 font-mono-num font-bold text-slate-900 dark:text-white">
                    {ord.code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {ord.customerName}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 font-mono-num">
                      {ord.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600 dark:text-slate-300">
                    {ord.items
                      .map((i) => `${i.productName} (${i.variant}) ×${i.quantity}`)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono-num font-bold text-orange-600 dark:text-orange-400">
                    {formatVnd(ord.total)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        handleOrderStatusChange(
                          ord.code,
                          e.target.value as OrderStatus
                        )
                      }
                      className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-bold focus:outline-none"
                    >
                      {Object.entries(ORDER_STATUS_META).map(([k, meta]) => (
                        <option key={k} value={k}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
