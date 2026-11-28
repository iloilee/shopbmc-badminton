import { NextRequest, NextResponse } from "next/server";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Vui lòng nhập đầy đủ thông tin.",
        },
        { status: 400 }
      );
    }

    const repo = getStoreRepository();
    const hasAdmin = await repo.hasAdminUser();
    if (!hasAdmin) {
      return NextResponse.json(
        { error: "Chưa có tài khoản quản trị. Vui lòng khởi tạo lần đầu." },
        { status: 400 }
      );
    }

    const user = await repo.getAdminUserByUsername(parsed.data.username);
    const valid =
      user !== null &&
      (await verifyPassword(
        parsed.data.password,
        user.passwordHash,
        user.passwordSalt
      ));

    if (!valid || !user) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const token = await createAdminSessionToken(user.username);
    const response = NextResponse.json({
      authenticated: true,
      username: user.username,
    });
    response.cookies.set({
      ...buildAdminCookieOptions(),
      value: token,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Không thể xử lý đăng nhập." },
      { status: 500 }
    );
  }
}
