import { z } from "zod";

const COMMON_WEAK_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password123",
  "qwerty123",
  "admin123",
  "admin1234",
  "shopbmc123",
  "00000000",
  "11111111",
]);

const emailFormat = z.string().email();
const usernameFormat = z.string().regex(/^[a-zA-Z0-9._-]{3,64}$/);

export const identifierSchema = z
  .string()
  .trim()
  .min(3, "Nhập email hợp lệ hoặc tên đăng nhập (3–64 ký tự)")
  .max(120, "Email hoặc tên đăng nhập tối đa 120 ký tự")
  .transform((val) => val.toLowerCase())
  .refine(
    (val) =>
      emailFormat.safeParse(val).success ||
      usernameFormat.safeParse(val).success,
    "Nhập email hợp lệ hoặc tên đăng nhập (3–64 ký tự)"
  );

export const strongPasswordSchema = z
  .string()
  .min(8, "Mật khẩu tối thiểu 8 ký tự")
  .max(128, "Mật khẩu tối đa 128 ký tự")
  .refine(
    (val) => !COMMON_WEAK_PASSWORDS.has(val.trim().toLowerCase()),
    "Mật khẩu này quá phổ biến, vui lòng chọn mật khẩu hoặc cụm mật khẩu khác"
  );

export const categorySchema = z.enum([
  "rackets",
  "shoes",
  "apparel",
  "accessories",
]);

export const orderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "shipping",
  "delivered",
  "cancelled",
]);

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập đường dẫn hình ảnh")
  .refine(
    (val) => val.startsWith("/images/") || val.startsWith("https://"),
    "Đường dẫn ảnh phải bắt đầu bằng /images/ hoặc https://"
  );

export const createOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Họ tên tối thiểu 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, "Số điện thoại phải bắt đầu bằng 0 và có 10–11 chữ số"),
  email: z
    .string()
    .trim()
    .email("Email không hợp lệ")
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .trim()
    .min(8, "Địa chỉ giao hàng tối thiểu 8 ký tự")
    .max(250, "Địa chỉ tối đa 250 ký tự"),
  paymentMethod: z.enum(["cod", "bank_transfer"]),
  couponCode: z.string().trim().max(32).optional().or(z.literal("")),
  note: z.string().trim().max(300).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        variant: z.string().trim().min(1).max(60),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Giỏ hàng phải có ít nhất 1 sản phẩm"),
});

export const productPayloadSchema = z
  .object({
    name: z.string().trim().min(2, "Tên sản phẩm tối thiểu 2 ký tự").max(160),
    brand: z.string().trim().min(2, "Thương hiệu tối thiểu 2 ký tự").max(60),
    category: categorySchema,
    price: z.number().int().positive("Giá bán phải lớn hơn 0"),
    originalPrice: z.number().int().positive().nullable().optional(),
    image: safeImageUrlSchema,
    badge: z.string().trim().max(40).nullable().optional(),
    stock: z.number().int().min(0, "Tồn kho không được âm").max(10000),
    rating: z.number().min(1).max(5).optional(),
    variants: z.array(z.string().trim().min(1)).min(1, "Cần ít nhất 1 phân loại"),
    specs: z.record(z.string(), z.string()),
    description: z.string().trim().min(10, "Mô tả tối thiểu 10 ký tự").max(2000),
    featured: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.originalPrice === null ||
      data.originalPrice === undefined ||
      data.originalPrice >= data.price,
    {
      message: "Giá gốc phải lớn hơn hoặc bằng giá bán",
      path: ["originalPrice"],
    }
  );

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export const adminSetupSchema = z.object({
  identifier: identifierSchema,
  password: strongPasswordSchema,
});

export const adminLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email hoặc tên đăng nhập")
    .max(120)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Vui lòng nhập mật khẩu").max(128),
});

export const adminChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại").max(128),
  newPassword: strongPasswordSchema,
});
