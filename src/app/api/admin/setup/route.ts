import { NextRequest, NextResponse } from "next/server";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
  hashPassword,
} from "@/lib/auth";
import { StoreServiceError } from "@/lib/db";
import { getStoreRepository } from "@/lib/store-context";
import { adminSetupSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = adminSetupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Thông tin khởi tạo không hợp lệ.",
        },
        { status: 400 }
      );
    }

    const repo = getStoreRepository();
    const { hash, salt } = await hashPassword(parsed.data.password);
    const created = await repo.createInitialAdmin(
      parsed.data.username,
      hash,
      salt
    );

    const token = await createAdminSessionToken(created.username);
    const response = NextResponse.json(
      { authenticated: true, username: created.username },
      { status: 201 }
    );
    response.cookies.set({
      ...buildAdminCookieOptions(),
      value: token,
    });
    return response;
  } catch (err) {
    if (err instanceof StoreServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Không thể khởi tạo tài khoản quản trị." },
      { status: 500 }
    );
  }
}
