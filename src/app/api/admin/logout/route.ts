import { NextResponse } from "next/server";
import { buildAdminCookieOptions } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set({
    ...buildAdminCookieOptions(0),
    value: "",
  });
  return response;
}
