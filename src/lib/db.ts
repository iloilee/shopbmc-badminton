import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { slugify } from "./format";
import { calculateOrderTotals } from "./pricing";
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

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER,
      image TEXT NOT NULL,
      badge TEXT,
      stock INTEGER NOT NULL DEFAULT 10,
      rating REAL NOT NULL DEFAULT 4.8,
      variants_json TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      description TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      coupon_code TEXT,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(code);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      variant TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    );
  `);
}

function seedDatabase(db: DatabaseSync, seedFilePath: string) {
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM products")
    .get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const raw = fs.readFileSync(seedFilePath, "utf8");
  const seedProducts = JSON.parse(raw) as Product[];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, slug, name, brand, category, price, original_price,
      image, badge, stock, rating, variants_json, specs_json, description, featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec("BEGIN");
  try {
    for (const p of seedProducts) {
      insertProduct.run(
        p.id,
        p.slug,
        p.name,
        p.brand,
        p.category,
        p.price,
        p.originalPrice ?? null,
        p.image,
        p.badge ?? null,
        p.stock,
        p.rating,
        JSON.stringify(p.variants),
        JSON.stringify(p.specs),
        p.description,
        p.featured ? 1 : 0
      );
    }

    const demoOrders = [
      {
        code: "BMC-202601",
        customerName: "Trần Minh Tuấn",
        phone: "0903456789",
        email: "tuan.demo@example.com",
        address: "45 Lý Thường Kiệt, Quận 10, TP. HCM",
        paymentMethod: "cod",
        couponCode: "BMC10",
        status: "shipping",
        note: "Đan cước BG65 Ti mức 11kg",
        product: seedProducts[0],
        variant: "4U G5",
        quantity: 1,
      },
      {
        code: "BMC-202602",
        customerName: "Nguyễn Thảo Vy",
        phone: "0987654321",
        email: null,
        address: "18 Nguyễn Trãi, Thanh Xuân, Hà Nội",
        paymentMethod: "bank_transfer",
        couponCode: null,
        status: "delivered",
        note: "Giao giờ hành chính",
        product: seedProducts[16] ?? seedProducts[1],
        variant: "40",
        quantity: 1,
      },
    ];

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        code, customer_name, phone, email, address, payment_method,
        coupon_code, subtotal, discount, shipping_fee, total, status, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, product_name, product_image, variant, unit_price, quantity, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const d of demoOrders) {
      if (!d.product) continue;
      const pricing = calculateOrderTotals(
        [{ unitPrice: d.product.price, quantity: d.quantity }],
        d.couponCode
      );
      const result = insertOrder.run(
        d.code,
        d.customerName,
        d.phone,
        d.email,
        d.address,
        d.paymentMethod,
        pricing.appliedCoupon,
        pricing.subtotal,
        pricing.discount,
        pricing.shippingFee,
        pricing.total,
        d.status,
        d.note
      );
      insertItem.run(
        Number(result.lastInsertRowid),
        d.product.id,
        d.product.name,
        d.product.image,
        d.variant,
        d.product.price,
        d.quantity,
        d.product.price * d.quantity
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export class StoreRepository {
  private db: DatabaseSync;

  constructor(
    dbPath = path.join(process.cwd(), "data", "store.db"),
    seedFilePath = path.join(process.cwd(), "data", "products.json")
  ) {
    if (dbPath !== ":memory:") {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ":memory:") {
      this.db.exec("PRAGMA journal_mode = WAL;");
    }
    initializeSchema(this.db);
    seedDatabase(this.db, seedFilePath);
  }

  close() {
    this.db.close();
  }

  listProducts(filters: ProductFilters = {}): {
    items: Product[];
    total: number;
    brands: string[];
  } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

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

    const totalRow = this.db
      .prepare(`SELECT COUNT(*) as cnt FROM products ${where}`)
      .get(...params) as { cnt: number };

    const limit = Math.max(1, Math.min(filters.limit ?? 100, 100));
    const page = Math.max(1, filters.page ?? 1);
    const offset = (page - 1) * limit;

    const rows = this.db
      .prepare(`SELECT * FROM products ${where} ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset) as unknown as ProductRow[];

    const brandRows = this.db
      .prepare("SELECT DISTINCT brand FROM products ORDER BY brand ASC")
      .all() as unknown as { brand: string }[];

    return {
      items: rows.map(mapProduct),
      total: totalRow.cnt,
      brands: brandRows.map((b) => b.brand),
    };
  }

  getCategoryCounts(): Record<CategoryKey, number> {
    const rows = this.db
      .prepare("SELECT category, COUNT(*) as cnt FROM products GROUP BY category")
      .all() as unknown as { category: CategoryKey; cnt: number }[];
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

  getProductBySlug(slug: string): Product | null {
    const row = this.db
      .prepare("SELECT * FROM products WHERE slug = ?")
      .get(slug) as unknown as ProductRow | undefined;
    return row ? mapProduct(row) : null;
  }

  getProductById(id: number): Product | null {
    const row = this.db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(id) as unknown as ProductRow | undefined;
    return row ? mapProduct(row) : null;
  }

  getRelatedProducts(
    category: CategoryKey,
    excludeId: number,
    limit = 4
  ): Product[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM products WHERE category = ? AND id != ? ORDER BY featured DESC, id ASC LIMIT ?"
      )
      .all(category, excludeId, limit) as unknown as ProductRow[];
    return rows.map(mapProduct);
  }

  createProduct(input: ProductInput): Product {
    let slug = slugify(input.name);
    const existing = this.db
      .prepare("SELECT id FROM products WHERE slug = ?")
      .get(slug) as { id: number } | undefined;
    if (existing) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const result = this.db
      .prepare(
        `INSERT INTO products (
          slug, name, brand, category, price, original_price, image, badge,
          stock, rating, variants_json, specs_json, description, featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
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
        input.featured ? 1 : 0
      );

    return this.getProductById(Number(result.lastInsertRowid))!;
  }

  updateProduct(id: number, input: Partial<ProductInput>): Product | null {
    const current = this.getProductById(id);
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

    this.db
      .prepare(
        `UPDATE products SET
          name = ?, brand = ?, category = ?, price = ?, original_price = ?,
          image = ?, badge = ?, stock = ?, rating = ?, variants_json = ?,
          specs_json = ?, description = ?, featured = ?
        WHERE id = ?`
      )
      .run(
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
        id
      );

    return this.getProductById(id);
  }

  deleteProduct(id: number): boolean {
    const res = this.db.prepare("DELETE FROM products WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  }

  createOrder(input: CreateOrderInput): Order {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const resolvedLines: {
        product: ProductRow;
        variant: string;
        quantity: number;
      }[] = [];

      // Aggregate requested quantity per productId to validate combined stock safely
      const qtyByProduct = new Map<number, number>();
      for (const line of input.items) {
        qtyByProduct.set(
          line.productId,
          (qtyByProduct.get(line.productId) ?? 0) + line.quantity
        );
      }

      const selectProduct = this.db.prepare(
        "SELECT * FROM products WHERE id = ?"
      );

      for (const [productId, totalQty] of qtyByProduct.entries()) {
        const prod = selectProduct.get(productId) as unknown as
          | ProductRow
          | undefined;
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
      }

      for (const line of input.items) {
        const prod = selectProduct.get(line.productId) as unknown as ProductRow;
        resolvedLines.push({
          product: prod,
          variant: line.variant,
          quantity: line.quantity,
        });
      }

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

      const code = `BMC-${crypto.randomInt(100000, 999999)}`;

      const orderRes = this.db
        .prepare(
          `INSERT INTO orders (
            code, customer_name, phone, email, address, payment_method,
            coupon_code, subtotal, discount, shipping_fee, total, status, note
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
        )
        .run(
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
          input.note?.trim() || null
        );

      const orderId = Number(orderRes.lastInsertRowid);

      const insertItem = this.db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, variant, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const decrementStock = this.db.prepare(
        "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?"
      );

      for (const line of resolvedLines) {
        insertItem.run(
          orderId,
          line.product.id,
          line.product.name,
          line.product.image,
          line.variant,
          line.product.price,
          line.quantity,
          line.product.price * line.quantity
        );
        const upd = decrementStock.run(
          line.quantity,
          line.product.id,
          line.quantity
        );
        if (Number(upd.changes) === 0) {
          throw new StoreServiceError(
            `Không đủ tồn kho cho "${line.product.name}".`,
            409
          );
        }
      }

      this.db.exec("COMMIT");
      return this.getOrderByCode(code)!;
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  getOrderByCode(code: string): Order | null {
    const normalized = code.trim().toUpperCase();
    const row = this.db
      .prepare("SELECT * FROM orders WHERE UPPER(code) = ?")
      .get(normalized) as unknown as OrderRow | undefined;
    if (!row) return null;

    const itemRows = this.db
      .prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC")
      .all(row.id) as unknown as OrderItemRow[];

    return mapOrder(row, itemRows.map(mapOrderItem));
  }

  listOrders(): Order[] {
    const orderRows = this.db
      .prepare("SELECT * FROM orders ORDER BY id DESC")
      .all() as unknown as OrderRow[];

    const selectItems = this.db.prepare(
      "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC"
    );

    return orderRows.map((row) => {
      const items = selectItems.all(row.id) as unknown as OrderItemRow[];
      return mapOrder(row, items.map(mapOrderItem));
    });
  }

  updateOrderStatus(code: string, status: OrderStatus): Order | null {
    const normalized = code.trim().toUpperCase();
    const res = this.db
      .prepare("UPDATE orders SET status = ? WHERE UPPER(code) = ?")
      .run(status, normalized);
    if (Number(res.changes) === 0) return null;
    return this.getOrderByCode(normalized);
  }

  getAdminStats(): AdminStats {
    const revenueRow = this.db
      .prepare(
        "SELECT COALESCE(SUM(total), 0) as rev, COUNT(*) as cnt FROM orders WHERE status != 'cancelled'"
      )
      .get() as { rev: number; cnt: number };

    const pendingRow = this.db
      .prepare("SELECT COUNT(*) as cnt FROM orders WHERE status = 'pending'")
      .get() as { cnt: number };

    const prodRow = this.db
      .prepare("SELECT COUNT(*) as cnt FROM products")
      .get() as { cnt: number };

    const lowStockRow = this.db
      .prepare("SELECT COUNT(*) as cnt FROM products WHERE stock <= 10")
      .get() as { cnt: number };

    return {
      totalRevenue: revenueRow.rev,
      totalOrders: revenueRow.cnt,
      pendingOrders: pendingRow.cnt,
      totalProducts: prodRow.cnt,
      lowStockCount: lowStockRow.cnt,
    };
  }
}

const globalForStore = globalThis as unknown as {
  __bmcStoreRepo?: StoreRepository;
};

export function getStoreRepository(): StoreRepository {
  if (!globalForStore.__bmcStoreRepo) {
    globalForStore.__bmcStoreRepo = new StoreRepository();
  }
  return globalForStore.__bmcStoreRepo;
}
