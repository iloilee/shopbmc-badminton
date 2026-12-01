import { slugify } from "./format";
import { calculateOrderTotals } from "./pricing";
import type { SqlExecutor, SqlStatement } from "./sql";
import type {
  AdminStats,
  CategoryKey,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductFilters,
  ProductInput,
} from "./types";

interface ProductRow {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: CategoryKey;
  price: number;
  original_price: number | null;
  image: string;
  badge: string | null;
  stock: number;
  rating: number;
  variants_json: string;
  specs_json: string;
  description: string;
  featured: number;
}

interface OrderRow {
  id: number;
  code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  address: string;
  payment_method: PaymentMethod;
  coupon_code: string | null;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  note: string | null;
  created_at: string;
}

interface OrderItemRow {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  variant: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

interface AdminUserRow {
  id: number;
  username: string;
  password_hash: string;
  password_salt: string;
}

interface AdminSessionRow {
  id: string;
  user_id: number;
  username: string;
  created_at: number;
  last_seen_at: number;
  expires_at: number;
}

interface AuthAttemptRow {
  key: string;
  failed_count: number;
  window_start: number;
  locked_until: number;
}

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  note?: string;
  items: {
    productId: number;
    variant: string;
    quantity: number;
  }[];
}

export class StoreServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const RATE_LIMIT_MAX_FAILS = 5;
export const RATE_LIMIT_WINDOW_SEC = 15 * 60;
export const ORDER_CREATE_RATE_LIMIT_MAX = 5;
export const ORDER_CREATE_RATE_LIMIT_WINDOW_SEC = 10 * 60;
export const ORDER_LOOKUP_RATE_LIMIT_MAX = 20;
export const ORDER_LOOKUP_RATE_LIMIT_WINDOW_SEC = 5 * 60;

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: row.category,
    price: row.price,
    originalPrice: row.original_price,
    image: row.image,
    badge: row.badge,
    stock: row.stock,
    rating: row.rating,
    variants: JSON.parse(row.variants_json) as string[],
    specs: JSON.parse(row.specs_json) as Record<string, string>,
    description: row.description,
    featured: row.featured === 1,
  };
}

function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    productName: row.product_name,
    productImage: row.product_image,
    variant: row.variant,
    unitPrice: row.unit_price,
    quantity: row.quantity,
    lineTotal: row.line_total,
  };
}

function mapOrder(row: OrderRow, items: OrderItem[]): Order {
  return {
    id: row.id,
    code: row.code,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    paymentMethod: row.payment_method,
    couponCode: row.coupon_code,
    subtotal: row.subtotal,
    discount: row.discount,
    shippingFee: row.shipping_fee,
    total: row.total,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
    items,
  };
}

function generateOrderCode(): string {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  const sixDigits = 100000 + (arr[0] % 900000);
  return `BMC-${sixDigits}`;
}

export class StoreRepository {
  constructor(private db: SqlExecutor) {}

  async listProducts(filters: ProductFilters = {}): Promise<{
    items: Product[];
    total: number;
    brands: string[];
  }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.category && filters.category !== "all") {
      conditions.push("category = ?");
      params.push(filters.category);
    }

    if (filters.brand && filters.brand !== "all") {
      conditions.push("LOWER(brand) = LOWER(?)");
      params.push(filters.brand);
    }

    if (filters.q && filters.q.trim()) {
      const term = `%${filters.q.trim().toLowerCase()}%`;
      conditions.push(
        "(LOWER(name) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(description) LIKE ?)"
      );
      params.push(term, term, term);
    }

    if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
      conditions.push("price >= ?");
      params.push(filters.minPrice);
    }

    if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
      conditions.push("price <= ?");
      params.push(filters.maxPrice);
    }

    if (filters.featured) {
      conditions.push("featured = 1");
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    let orderBy = "ORDER BY featured DESC, id ASC";
    if (filters.sort === "price-asc") orderBy = "ORDER BY price ASC, id ASC";
    else if (filters.sort === "price-desc") orderBy = "ORDER BY price DESC, id ASC";
    else if (filters.sort === "rating") orderBy = "ORDER BY rating DESC, id ASC";
    else if (filters.sort === "newest") orderBy = "ORDER BY id DESC";

    const totalRow = await this.db.get<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM products ${where}`,
      params
    );

    const limit = Math.max(1, Math.min(filters.limit ?? 100, 100));
    const page = Math.max(1, filters.page ?? 1);
    const offset = (page - 1) * limit;

    const rows = await this.db.all<ProductRow>(
      `SELECT * FROM products ${where} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const brandRows = await this.db.all<{ brand: string }>(
      "SELECT DISTINCT brand FROM products ORDER BY brand ASC"
    );

    return {
      items: rows.map(mapProduct),
      total: totalRow?.cnt ?? 0,
      brands: brandRows.map((b) => b.brand),
    };
  }

  async getCategoryCounts(): Promise<Record<CategoryKey, number>> {
    const rows = await this.db.all<{ category: CategoryKey; cnt: number }>(
      "SELECT category, COUNT(*) as cnt FROM products GROUP BY category"
    );
    const counts: Record<CategoryKey, number> = {
      rackets: 0,
      shoes: 0,
      apparel: 0,
      accessories: 0,
    };
    for (const r of rows) {
      counts[r.category] = r.cnt;
    }
    return counts;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const row = await this.db.get<ProductRow>(
      "SELECT * FROM products WHERE slug = ?",
      [slug]
    );
    return row ? mapProduct(row) : null;
  }

  async getProductById(id: number): Promise<Product | null> {
    const row = await this.db.get<ProductRow>(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );
    return row ? mapProduct(row) : null;
  }

  async getRelatedProducts(
    category: CategoryKey,
    excludeId: number,
    limit = 4
  ): Promise<Product[]> {
    const rows = await this.db.all<ProductRow>(
      "SELECT * FROM products WHERE category = ? AND id != ? ORDER BY featured DESC, id ASC LIMIT ?",
      [category, excludeId, limit]
    );
    return rows.map(mapProduct);
  }

  async createProduct(input: ProductInput): Promise<Product> {
    let slug = slugify(input.name);
    const existing = await this.db.get<{ id: number }>(
      "SELECT id FROM products WHERE slug = ?",
      [slug]
    );
    if (existing) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const result = await this.db.run(
      `INSERT INTO products (
        slug, name, brand, category, price, original_price, image, badge,
        stock, rating, variants_json, specs_json, description, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        input.name,
        input.brand,
        input.category,
        input.price,
        input.originalPrice ?? null,
        input.image,
        input.badge ?? null,
        input.stock,
        input.rating ?? 4.8,
        JSON.stringify(input.variants),
        JSON.stringify(input.specs),
        input.description,
        input.featured ? 1 : 0,
      ]
    );

    const created = await this.getProductById(Number(result.lastInsertRowid));
    if (!created) {
      throw new StoreServiceError("Không thể đọc lại sản phẩm vừa tạo.", 500);
    }
    return created;
  }

  async updateProduct(
    id: number,
    input: Partial<ProductInput>
  ): Promise<Product | null> {
    const current = await this.getProductById(id);
    if (!current) return null;

    const merged: ProductInput = {
      name: input.name ?? current.name,
      brand: input.brand ?? current.brand,
      category: input.category ?? current.category,
      price: input.price ?? current.price,
      originalPrice:
        input.originalPrice !== undefined
          ? input.originalPrice
          : current.originalPrice,
      image: input.image ?? current.image,
      badge: input.badge !== undefined ? input.badge : current.badge,
      stock: input.stock ?? current.stock,
      rating: input.rating ?? current.rating,
      variants: input.variants ?? current.variants,
      specs: input.specs ?? current.specs,
      description: input.description ?? current.description,
      featured: input.featured ?? current.featured,
    };

    await this.db.run(
      `UPDATE products SET
        name = ?, brand = ?, category = ?, price = ?, original_price = ?,
        image = ?, badge = ?, stock = ?, rating = ?, variants_json = ?,
        specs_json = ?, description = ?, featured = ?
      WHERE id = ?`,
      [
        merged.name,
        merged.brand,
        merged.category,
        merged.price,
        merged.originalPrice ?? null,
        merged.image,
        merged.badge ?? null,
        merged.stock,
        merged.rating ?? 4.8,
        JSON.stringify(merged.variants),
        JSON.stringify(merged.specs),
        merged.description,
        merged.featured ? 1 : 0,
        id,
      ]
    );

    return this.getProductById(id);
  }

  async deleteProduct(id: number): Promise<boolean> {
    const res = await this.db.run("DELETE FROM products WHERE id = ?", [id]);
    return res.changes > 0;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const qtyByProduct = new Map<number, number>();
    for (const line of input.items) {
      qtyByProduct.set(
        line.productId,
        (qtyByProduct.get(line.productId) ?? 0) + line.quantity
      );
    }

    const productMap = new Map<number, ProductRow>();
    for (const [productId, totalQty] of qtyByProduct.entries()) {
      const prod = await this.db.get<ProductRow>(
        "SELECT * FROM products WHERE id = ?",
        [productId]
      );
      if (!prod) {
        throw new StoreServiceError(
          `Sản phẩm #${productId} không tồn tại.`,
          404
        );
      }
      if (prod.stock < totalQty) {
        throw new StoreServiceError(
          `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} trong kho.`,
          409
        );
      }
      productMap.set(productId, prod);
    }

    const resolvedLines = input.items.map((line) => ({
      product: productMap.get(line.productId)!,
      variant: line.variant,
      quantity: line.quantity,
    }));

    const pricing = calculateOrderTotals(
      resolvedLines.map((l) => ({
        unitPrice: l.product.price,
        quantity: l.quantity,
      })),
      input.couponCode
    );

    if (pricing.couponError) {
      throw new StoreServiceError(pricing.couponError, 400);
    }

    const code = generateOrderCode();
    const statements: SqlStatement[] = [
      {
        sql: `INSERT INTO orders (
          code, customer_name, phone, email, address, payment_method,
          coupon_code, subtotal, discount, shipping_fee, total, status, note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        params: [
          code,
          input.customerName,
          input.phone,
          input.email?.trim() || null,
          input.address,
          input.paymentMethod,
          pricing.appliedCoupon,
          pricing.subtotal,
          pricing.discount,
          pricing.shippingFee,
          pricing.total,
          input.note?.trim() || null,
        ],
      },
    ];

    for (const line of resolvedLines) {
      statements.push({
        sql: `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, variant, unit_price, quantity, line_total
        ) VALUES ((SELECT id FROM orders WHERE code = ?), ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          code,
          line.product.id,
          line.product.name,
          line.product.image,
          line.variant,
          line.product.price,
          line.quantity,
          line.product.price * line.quantity,
        ],
      });
    }

    for (const [productId, totalQty] of qtyByProduct.entries()) {
      statements.push({
        sql: "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        params: [totalQty, productId, totalQty],
      });
    }

    await this.db.batch(statements);

    const created = await this.getOrderByCode(code);
    if (!created) {
      throw new StoreServiceError("Không thể khởi tạo đơn hàng.", 500);
    }
    return created;
  }

  async getOrderByCode(code: string): Promise<Order | null> {
    const normalized = code.trim().toUpperCase();
    const row = await this.db.get<OrderRow>(
      "SELECT * FROM orders WHERE UPPER(code) = ?",
      [normalized]
    );
    if (!row) return null;

    const itemRows = await this.db.all<OrderItemRow>(
      "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC",
      [row.id]
    );

    return mapOrder(row, itemRows.map(mapOrderItem));
  }

  async listOrders(): Promise<Order[]> {
    const orderRows = await this.db.all<OrderRow>(
      "SELECT * FROM orders ORDER BY id DESC"
    );

    const orders: Order[] = [];
    for (const row of orderRows) {
      const items = await this.db.all<OrderItemRow>(
        "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC",
        [row.id]
      );
      orders.push(mapOrder(row, items.map(mapOrderItem)));
    }
    return orders;
  }

  async updateOrderStatus(
    code: string,
    status: OrderStatus
  ): Promise<Order | null> {
    const normalized = code.trim().toUpperCase();
    const res = await this.db.run(
      "UPDATE orders SET status = ? WHERE UPPER(code) = ?",
      [status, normalized]
    );
    if (res.changes === 0) return null;
    return this.getOrderByCode(normalized);
  }

  async getAdminStats(): Promise<AdminStats> {
    const revenueRow = await this.db.get<{ rev: number; cnt: number }>(
      "SELECT COALESCE(SUM(total), 0) as rev, COUNT(*) as cnt FROM orders WHERE status != 'cancelled'"
    );

    const pendingRow = await this.db.get<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM orders WHERE status = 'pending'"
    );

    const prodRow = await this.db.get<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM products"
    );

    const lowStockRow = await this.db.get<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM products WHERE stock <= 10"
    );

    return {
      totalRevenue: revenueRow?.rev ?? 0,
      totalOrders: revenueRow?.cnt ?? 0,
      pendingOrders: pendingRow?.cnt ?? 0,
      totalProducts: prodRow?.cnt ?? 0,
      lowStockCount: lowStockRow?.cnt ?? 0,
    };
  }

  async hasAdminUser(): Promise<boolean> {
    const row = await this.db.get<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM admin_users"
    );
    return (row?.cnt ?? 0) > 0;
  }

  async getAdminUserByUsername(identifier: string): Promise<{
    id: number;
    username: string;
    passwordHash: string;
    passwordSalt: string;
  } | null> {
    const normalized = identifier.trim().toLowerCase();
    const row = await this.db.get<AdminUserRow>(
      "SELECT id, username, password_hash, password_salt FROM admin_users WHERE LOWER(username) = ?",
      [normalized]
    );
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      passwordHash: row.password_hash,
      passwordSalt: row.password_salt,
    };
  }

  async createInitialAdmin(
    identifier: string,
    passwordHash: string,
    passwordSalt: string
  ): Promise<{ id: number; username: string }> {
    const exists = await this.hasAdminUser();
    if (exists) {
      throw new StoreServiceError("Tài khoản quản trị đã được khởi tạo.", 403);
    }

    const normalized = identifier.trim().toLowerCase();
    try {
      await this.db.run(
        "INSERT INTO admin_users (id, username, password_hash, password_salt) VALUES (1, ?, ?, ?)",
        [normalized, passwordHash, passwordSalt]
      );
      return { id: 1, username: normalized };
    } catch {
      throw new StoreServiceError("Tài khoản quản trị đã được khởi tạo.", 403);
    }
  }

  async updateAdminPassword(
    userId: number,
    passwordHash: string,
    passwordSalt: string
  ): Promise<void> {
    await this.db.run(
      "UPDATE admin_users SET password_hash = ?, password_salt = ? WHERE id = ?",
      [passwordHash, passwordSalt, userId]
    );
  }

  async createSession(
    sessionIdHash: string,
    userId: number,
    userAgent: string | null,
    ipAddress: string | null,
    nowSec: number,
    expiresAtSec: number
  ): Promise<void> {
    await this.db.run(
      `INSERT INTO admin_sessions (
        id, user_id, user_agent, ip_address, created_at, last_seen_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sessionIdHash, userId, userAgent, ipAddress, nowSec, nowSec, expiresAtSec]
    );
  }

  async getSessionWithUser(sessionIdHash: string): Promise<{
    id: string;
    userId: number;
    username: string;
    createdAt: number;
    lastSeenAt: number;
    expiresAt: number;
  } | null> {
    const row = await this.db.get<AdminSessionRow>(
      `SELECT s.id, s.user_id, u.username, s.created_at, s.last_seen_at, s.expires_at
       FROM admin_sessions s
       INNER JOIN admin_users u ON u.id = s.user_id
       WHERE s.id = ?`,
      [sessionIdHash]
    );
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      username: row.username,
      createdAt: row.created_at,
      lastSeenAt: row.last_seen_at,
      expiresAt: row.expires_at,
    };
  }

  async touchSession(sessionIdHash: string, nowSec: number): Promise<void> {
    await this.db.run(
      "UPDATE admin_sessions SET last_seen_at = ? WHERE id = ?",
      [nowSec, sessionIdHash]
    );
  }

  async deleteSession(sessionIdHash: string): Promise<void> {
    await this.db.run("DELETE FROM admin_sessions WHERE id = ?", [
      sessionIdHash,
    ]);
  }

  async deleteAllUserSessions(userId: number): Promise<void> {
    await this.db.run("DELETE FROM admin_sessions WHERE user_id = ?", [userId]);
  }

  async pruneExpiredSessions(nowSec: number): Promise<void> {
    await this.db.run("DELETE FROM admin_sessions WHERE expires_at < ?", [
      nowSec,
    ]);
  }

  async checkRateLimit(
    keys: string[],
    nowSec: number
  ): Promise<{ blocked: boolean; retryAfterSec: number }> {
    let maxRetry = 0;
    for (const key of keys) {
      const row = await this.db.get<AuthAttemptRow>(
        "SELECT * FROM auth_attempts WHERE key = ?",
        [key]
      );
      if (row && row.locked_until > nowSec) {
        maxRetry = Math.max(maxRetry, row.locked_until - nowSec);
      }
    }
    return { blocked: maxRetry > 0, retryAfterSec: maxRetry };
  }

  async recordFailedAttempt(keys: string[], nowSec: number): Promise<void> {
    for (const key of keys) {
      const row = await this.db.get<AuthAttemptRow>(
        "SELECT * FROM auth_attempts WHERE key = ?",
        [key]
      );
      if (!row || nowSec - row.window_start > RATE_LIMIT_WINDOW_SEC) {
        await this.db.run(
          `INSERT INTO auth_attempts (key, failed_count, window_start, locked_until)
           VALUES (?, 1, ?, 0)
           ON CONFLICT(key) DO UPDATE SET failed_count = 1, window_start = ?, locked_until = 0`,
          [key, nowSec, nowSec]
        );
      } else {
        const nextCount = row.failed_count + 1;
        const lockedUntil =
          nextCount >= RATE_LIMIT_MAX_FAILS ? nowSec + RATE_LIMIT_WINDOW_SEC : 0;
        await this.db.run(
          "UPDATE auth_attempts SET failed_count = ?, locked_until = ? WHERE key = ?",
          [nextCount, lockedUntil, key]
        );
      }
    }
  }

  async clearFailedAttempts(keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.db.run("DELETE FROM auth_attempts WHERE key = ?", [key]);
    }
  }

  async consumeRateLimit(
    key: string,
    maxRequests: number,
    windowSec: number,
    nowSec: number
  ): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
    const row = await this.db.get<AuthAttemptRow>(
      "SELECT * FROM auth_attempts WHERE key = ?",
      [key]
    );

    if (!row || nowSec - row.window_start >= windowSec) {
      const windowEnd = nowSec + windowSec;
      await this.db.run(
        `INSERT INTO auth_attempts (key, failed_count, window_start, locked_until)
         VALUES (?, 1, ?, ?)
         ON CONFLICT(key) DO UPDATE SET failed_count = 1, window_start = ?, locked_until = ?`,
        [key, nowSec, windowEnd, nowSec, windowEnd]
      );
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - 1),
        retryAfterSec: 0,
      };
    }

    if (row.failed_count >= maxRequests) {
      const retryAfterSec = Math.max(1, row.window_start + windowSec - nowSec);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    const nextCount = row.failed_count + 1;
    await this.db.run(
      "UPDATE auth_attempts SET failed_count = ? WHERE key = ?",
      [nextCount, key]
    );
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - nextCount),
      retryAfterSec: 0,
    };
  }
}
