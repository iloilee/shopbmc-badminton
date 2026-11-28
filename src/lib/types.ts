export type CategoryKey = "rackets" | "shoes" | "apparel" | "accessories";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipping"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "bank_transfer";

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: CategoryKey;
  price: number;
  originalPrice: number | null;
  image: string;
  badge: string | null;
  stock: number;
  rating: number;
  variants: string[];
  specs: Record<string, string>;
  description: string;
  featured: boolean;
}

export interface ProductInput {
  name: string;
  brand: string;
  category: CategoryKey;
  price: number;
  originalPrice?: number | null;
  image: string;
  badge?: string | null;
  stock: number;
  rating?: number;
  variants: string[];
  specs: Record<string, string>;
  description: string;
  featured?: boolean;
}

export interface ProductFilters {
  category?: CategoryKey | "all";
  brand?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price-asc" | "price-desc" | "rating";
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  variant: string;
  quantity: number;
  stock: number;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number | null;
  productName: string;
  productImage: string;
  variant: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  code: string;
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  paymentMethod: PaymentMethod;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalProducts: number;
  lowStockCount: number;
}
