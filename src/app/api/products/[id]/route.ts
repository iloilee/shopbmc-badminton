import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";
import { productPayloadSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const repo = getStoreRepository();
    const numericId = Number(id);
    const product =
      Number.isInteger(numericId) && numericId > 0
        ? await repo.getProductById(numericId)
        : await repo.getProductBySlug(id);

    if (!product) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json(
      { error: "Lỗi khi truy vấn sản phẩm." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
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
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json(
        { error: "ID không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = productPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const updated = await repo.updateProduct(numericId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json({ product: updated }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật sản phẩm." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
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
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json(
        { error: "ID không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const ok = await repo.deleteProduct(numericId);
    if (!ok) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json({ deleted: true }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Không thể xóa sản phẩm." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
