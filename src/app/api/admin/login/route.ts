import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  DUMMY_PASSWORD_HASH,
  DUMMY_PASSWORD_SALT,
  generateOpaqueSessionToken,
  getClientIp,
  hashSessionToken,
  isHttpsRequest,
  NO_STORE_HEADERS,
  SESSION_ABSOLUTE_TTL_SECONDS,
  verifyPassword,
  verifySameOrigin,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (CSRF)." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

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
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const repo = getStoreRepository();
    const hasAdmin = await repo.hasAdminUser();
    if (!hasAdmin) {
      return NextResponse.json(
        { error: "Chưa có tài khoản quản trị. Vui lòng khởi tạo lần đầu." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const clientIp = getClientIp(req);
    const rateKeys = [`ip:${clientIp}`, `acct:${parsed.data.identifier}`];

    const rate = await repo.checkRateLimit(rateKeys, nowSec);
    if (rate.blocked) {
      const mins = Math.max(1, Math.ceil(rate.retryAfterSec / 60));
      return NextResponse.json(
        {
          error: `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${mins} phút.`,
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

    const user = await repo.getAdminUserByUsername(parsed.data.identifier);

    // Always run PBKDF2 verification to keep response timing uniform across existing vs missing accounts
    const passwordMatches = await verifyPassword(
      parsed.data.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
      user?.passwordSalt ?? DUMMY_PASSWORD_SALT
    );

    if (!user || !passwordMatches) {
      await repo.recordFailedAttempt(rateKeys, nowSec);
      return NextResponse.json(
        { error: "Email/tài khoản hoặc mật khẩu không chính xác." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await repo.clearFailedAttempts(rateKeys);
    await repo.pruneExpiredSessions(nowSec);

    const rawToken = generateOpaqueSessionToken();
    const tokenHash = await hashSessionToken(rawToken);
    await repo.createSession(
      tokenHash,
      user.id,
      req.headers.get("user-agent")?.slice(0, 200) ?? null,
      clientIp,
      nowSec,
      nowSec + SESSION_ABSOLUTE_TTL_SECONDS
    );

    const response = NextResponse.json(
      { authenticated: true, username: user.username },
      { headers: NO_STORE_HEADERS }
    );
    response.cookies.set({
      ...buildSessionCookieOptions(isHttpsRequest(req)),
      value: rawToken,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Không thể xử lý đăng nhập." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
