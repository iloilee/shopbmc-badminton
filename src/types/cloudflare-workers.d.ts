declare module "cloudflare:workers" {
  import type { D1DatabaseLike } from "@/lib/sql";

  export const env: {
    DB: D1DatabaseLike;
    ADMIN_SESSION_SECRET?: string;
    [key: string]: unknown;
  };
}
