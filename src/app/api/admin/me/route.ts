import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getStoreRepository } from "@/lib/store-context";

export async function GET() {
  try {
    const repo = getStoreRepository();
    const hasAdmin = await repo.hasAdminUser();
    const username = hasAdmin ? await getAuthenticatedAdmin() : null;

    return NextResponse.json({
      authenticated: Boolean(username),
      ...(username ? { username } : {}),
      needsSetup: !hasAdmin,
    });
  } catch {
    return NextResponse.json(
      { authenticated: false, needsSetup: false },
      { status: 500 }
    );
  }
}
