import { NextRequest, NextResponse } from "next/server";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Vui lòng nhập đầy đủ thông tin." },
        { status: 400 }
      );
    }

    const { username, password } = parsed.data;
    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username);
    const response = NextResponse.json({ authenticated: true, username });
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
