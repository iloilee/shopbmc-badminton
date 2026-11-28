import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/auth";
import { maskPhone } from "@/lib/format";
import { getStoreRepository } from "@/lib/store-context";
import { updateOrderStatusSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const repo = getStoreRepository();
    const order = await repo.getOrderByCode(code);
    if (!order) {
      return NextResponse.json(
        { error: `Không tìm thấy đơn hàng với mã "${code}".` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: {
        ...order,
        phone: maskPhone(order.phone),
        email: null,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể tra cứu đơn hàng." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (CSRF)." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Chưa đăng nhập quản trị." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const { code } = await context.params;
    const body = await req.json();
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Trạng thái đơn hàng không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const updated = await repo.updateOrderStatus(code, parsed.data.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy đơn hàng." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json({ order: updated }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái đơn hàng." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
