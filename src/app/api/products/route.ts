import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  NO_STORE_HEADERS,
  verifySameOrigin,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";
import type { CategoryKey, ProductFilters } from "@/lib/types";
import { productPayloadSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = (sp.get("category") || "all") as CategoryKey | "all";
    const brand = sp.get("brand") || undefined;
    const q = sp.get("q") || undefined;
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const sort = (sp.get("sort") || undefined) as ProductFilters["sort"];
    const featured = sp.get("featured") === "true";
    const page = sp.get("page") ? Number(sp.get("page")) : 1;
    const limit = sp.get("limit") ? Number(sp.get("limit")) : 60;

    const repo = getStoreRepository();
    const result = await repo.listProducts({
      category,
      brand,
      q,
      minPrice: minPriceRaw ? Number(minPriceRaw) : undefined,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : undefined,
      sort,
      featured,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 60,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Không thể tải danh sách sản phẩm." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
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
    const body = await req.json();
    const parsed = productPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const created = await repo.createProduct(parsed.data);
    return NextResponse.json(
      { product: created },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Không thể tạo sản phẩm mới." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
