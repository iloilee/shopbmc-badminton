import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getStoreRepository } from "@/lib/db";
import { maskPhone } from "@/lib/format";
import { updateOrderStatusSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const repo = getStoreRepository();
    const order = repo.getOrderByCode(code);
    if (!order) {
      return NextResponse.json(
        { error: `Không tìm thấy đơn hàng với mã "${code}".` },
        { status: 404 }
      );
    }

    // Mask sensitive customer contact fields on public tracking endpoint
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
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const { code } = await context.params;
    const body = await req.json();
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Trạng thái đơn hàng không hợp lệ." },
        { status: 400 }
      );
    }

    const repo = getStoreRepository();
    const updated = repo.updateOrderStatus(code, parsed.data.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái đơn hàng." },
      { status: 500 }
    );
  }
}
