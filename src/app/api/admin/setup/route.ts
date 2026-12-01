import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  generateOpaqueSessionToken,
  getClientIp,
  hashPassword,
  hashSessionToken,
  isHttpsRequest,
  NO_STORE_HEADERS,
  SESSION_ABSOLUTE_TTL_SECONDS,
  verifySameOrigin,
} from "@/lib/auth";
import { StoreServiceError } from "@/lib/db";
import { getStoreRepository } from "@/lib/store-context";
import { adminSetupSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (CSRF)." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const repo = getStoreRepository();
    if (await repo.hasAdminUser()) {
      return NextResponse.json(
        { error: "Tài khoản quản trị đã được khởi tạo." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = adminSetupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Thông tin khởi tạo không hợp lệ.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { hash, salt } = await hashPassword(parsed.data.password);
    const created = await repo.createInitialAdmin(
      parsed.data.identifier,
      hash,
      salt
    );

    const rawToken = generateOpaqueSessionToken();
    const tokenHash = await hashSessionToken(rawToken);
    const nowSec = Math.floor(Date.now() / 1000);
    await repo.createSession(
      tokenHash,
      created.id,
      req.headers.get("user-agent")?.slice(0, 200) ?? null,
      getClientIp(req),
      nowSec,
      nowSec + SESSION_ABSOLUTE_TTL_SECONDS
    );

    const response = NextResponse.json(
      { authenticated: true, username: created.username },
      { status: 201, headers: NO_STORE_HEADERS }
    );
    response.cookies.set({
      ...buildSessionCookieOptions(isHttpsRequest(req)),
      value: rawToken,
    });
    return response;
  } catch (err) {
    if (err instanceof StoreServiceError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Không thể khởi tạo tài khoản quản trị." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
