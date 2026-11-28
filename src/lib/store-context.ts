import { env } from "cloudflare:workers";
import { StoreRepository } from "./db";
import { D1SqlExecutor } from "./sql";

export function getStoreRepository(): StoreRepository {
  return new StoreRepository(new D1SqlExecutor(env.DB));
}

export function getSessionSecret(): string | null {
  const fromEnv =
    typeof env.ADMIN_SESSION_SECRET === "string"
      ? env.ADMIN_SESSION_SECRET
      : process.env.ADMIN_SESSION_SECRET;
  return fromEnv && fromEnv.length >= 16 ? fromEnv : null;
}
