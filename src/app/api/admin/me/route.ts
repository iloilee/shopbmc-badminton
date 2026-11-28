import { NextResponse } from "next/server";
import { getAuthenticatedAdminSession, NO_STORE_HEADERS } from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";

export async function GET() {
  try {
    const repo = getStoreRepository();
    const hasAdmin = await repo.hasAdminUser();
    const session = hasAdmin ? await getAuthenticatedAdminSession() : null;

    return NextResponse.json(
      {
        authenticated: Boolean(session),
        ...(session ? { username: session.username } : {}),
        needsSetup: !hasAdmin,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { authenticated: false, needsSetup: false },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
