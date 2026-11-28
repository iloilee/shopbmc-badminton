import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  generateOpaqueSessionToken,
  getAuthenticatedAdminSession,
  getClientIp,
  hashPassword,
  hashSessionToken,
  isHttpsRequest,
  NO_STORE_HEADERS,
  SESSION_ABSOLUTE_TTL_SECONDS,
  verifyPassword,
  verifySameOrigin,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";
import { adminChangePasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (CSRF)." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const session = await getAuthenticatedAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Chưa đăng nhập quản trị." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const body = await req.json();
    const parsed = adminChangePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Mật khẩu mới không hợp lệ.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const user = await repo.getAdminUserByUsername(session.username);
    if (
      !user ||
      !(await verifyPassword(
        parsed.data.currentPassword,
        user.passwordHash,
        user.passwordSalt
      ))
    ) {
      return NextResponse.json(
        { error: "Mật khẩu hiện tại không chính xác." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { hash, salt } = await hashPassword(parsed.data.newPassword);
    await repo.updateAdminPassword(user.id, hash, salt);

    // Rotate session ID and revoke all prior sessions after credential change
    await repo.deleteAllUserSessions(user.id);
    const rawToken = generateOpaqueSessionToken();
    const tokenHash = await hashSessionToken(rawToken);
    const nowSec = Math.floor(Date.now() / 1000);
    await repo.createSession(
      tokenHash,
      user.id,
      req.headers.get("user-agent")?.slice(0, 200) ?? null,
      getClientIp(req),
      nowSec,
      nowSec + SESSION_ABSOLUTE_TTL_SECONDS
    );

    const response = NextResponse.json(
      { changed: true },
      { headers: NO_STORE_HEADERS }
    );
    response.cookies.set({
      ...buildSessionCookieOptions(isHttpsRequest(req)),
      value: rawToken,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Không thể đổi mật khẩu." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
