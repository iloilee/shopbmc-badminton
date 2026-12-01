import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, NO_STORE_HEADERS } from "@/lib/auth";
import {
  ORDER_CREATE_RATE_LIMIT_MAX,
  ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
  StoreServiceError,
} from "@/lib/db";
import { getStoreRepository } from "@/lib/store-context";
import { createOrderSchema } from "@/lib/validation";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Chưa đăng nhập quản trị." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const repo = getStoreRepository();
    const [orders, stats] = await Promise.all([
      repo.listOrders(),
      repo.getAdminStats(),
    ]);
    return NextResponse.json({ orders, stats }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Không thể tải danh sách đơn hàng." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const repo = getStoreRepository();
    const nowSec = Math.floor(Date.now() / 1000);
    const clientIp = getClientIp(req);
    const rate = await repo.consumeRateLimit(
      `order-create:ip:${clientIp}`,
      ORDER_CREATE_RATE_LIMIT_MAX,
      ORDER_CREATE_RATE_LIMIT_WINDOW_SEC,
      nowSec
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Bạn đang đặt hàng quá nhanh. Vui lòng thử lại sau ít phút.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(rate.retryAfterSec),
          },
        }
      );
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Thông tin đơn hàng không hợp lệ.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const order = await repo.createOrder(parsed.data);
    return NextResponse.json(
      { order },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    if (err instanceof StoreServiceError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Không thể tạo đơn hàng. Vui lòng thử lại." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
