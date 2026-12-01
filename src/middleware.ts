import { NextResponse, type NextRequest } from "next/server";
import { applySecurityHeaders } from "@/lib/security-headers";

export function middleware(_req: NextRequest) {
  const response = NextResponse.next();
  applySecurityHeaders(response.headers);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg).*)"],
};
