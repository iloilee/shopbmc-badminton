import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdminSession,
  hashSessionToken,
  HTTP_COOKIE_NAME,
  HTTPS_COOKIE_NAME,
  NO_STORE_HEADERS,
  readSessionTokenFromCookies,
  verifySameOrigin,
} from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (CSRF)." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  let allDevices = false;
  try {
    const body = (await req.json()) as { allDevices?: boolean };
    allDevices = Boolean(body?.allDevices);
  } catch {
    // Empty body is valid for standard logout
  }

  const repo = getStoreRepository();
  const rawToken = await readSessionTokenFromCookies();
  if (allDevices) {
    const session = await getAuthenticatedAdminSession();
    if (session) {
      await repo.deleteAllUserSessions(session.userId);
    }
  } else if (rawToken) {
    const tokenHash = await hashSessionToken(rawToken);
    await repo.deleteSession(tokenHash);
  }

  const response = NextResponse.json(
    { authenticated: false },
    { headers: NO_STORE_HEADERS }
  );
  response.cookies.set({
    name: HTTPS_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: true,
    maxAge: 0,
  });
  response.cookies.set({
    name: HTTP_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: false,
    maxAge: 0,
  });
  return response;
}
