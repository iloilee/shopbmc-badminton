# ShopBMC — Badminton E-Commerce Store (Portfolio Edition)

**Live Demo:** https://shopbmc.anubis.id.vn

A full-stack badminton equipment storefront rebuilt from a 2024 university HTML/CSS project into a production-deployed **Next.js App Router (`vinext`) + TypeScript + Tailwind CSS + Cloudflare D1** application on **Cloudflare Workers**, while preserving the clean refactored Vanilla HTML/CSS/JS version in `legacy/`.

---

## Project Evolution (Before → After)

| Phase | Scope | Key Improvements |
|---|---|---|
| **Original (2024)** | Raw static HTML pages | Inline duplicated CSS, broken navigation across pages, unstyled placeholder item lists, accidental browser-saved HTML dumps (`2 MB+`), exposed personal contact info, mixed product names/brands. |
| **Phase 1 — Cleanup & Data** | Clean repository & catalog | Removed all junk files & personal PII, reset Git history for a clean public portfolio, fixed product typos/brand mismatches, normalized **60 real badminton products** into `data/products.json`. |
| **Phase 2 — `legacy/`** | Refactored Vanilla Stack | Shared CSS design tokens, unified responsive header/footer across 5 pages, dynamic catalog search & filters, quick-view modal, `localStorage` cart drawer. |
| **Phase 3 — Cloudflare Full-Stack App** | Workers (`vinext`) + D1 | Next.js App Router compiled for Cloudflare Workers via `vinext`, **Cloudflare D1 (`shopbmc-db`)** serverless SQLite database, REST APIs, Zod validation, atomic batch checkout & stock decrement, order tracking, first-time `/admin` setup & CRUD dashboard, and Vitest test suite. |

---

## Tech Stack & Architecture

- **Frontend:** Next.js 15 App Router (via `vinext` + Vite), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Runtime & Database:** Cloudflare Workers + Cloudflare D1 (`migrations/0001_init.sql`, `migrations/0002_seed.sql`)
- **Validation & Security:**
  - Strict `zod` schemas for checkout, product CRUD, and initial admin setup
  - Parameterized SQL queries across all database operations
  - Server-side authoritative order pricing & atomic stock decrement via `D1Database.batch()`
  - First-time `/admin` owner initialization (`id = 1` single-admin constraint, accepts email or username, NIST-aligned 8–128 char password policy with common-password rejection, PBKDF2-SHA256 + server pepper, permanently locked once created)
  - Server-managed revocable opaque sessions stored as SHA-256 hashes in D1 `admin_sessions` (`__Host-sid` `HttpOnly; Secure; SameSite=Strict`, 30m idle & 8h absolute timeouts, session rotation on password change, all-device logout)
  - Brute-force rate limiting in D1 `auth_attempts`, constant-time anti-enumeration login, CSRF same-origin enforcement, and `Cache-Control: no-store` on all `/api/admin/*` responses
  - Public order lookup masks customer phone numbers (`090***6789`)
- **Testing:** Vitest (`tests/pricing.test.ts`, `tests/validation.test.ts`, `tests/auth.test.ts`, `tests/db-orders.test.ts` using in-memory `node:sqlite`)

---

## Quick Start (Local & Cloudflare Deploy)

### 1. Install Dependencies & Run Tests
```bash
npm install
npm test          # Vitest unit & in-memory SQLite tests
npm run typecheck # TypeScript strict check
```

### 2. Run Locally with Cloudflare Workers + Local D1
```bash
npx wrangler d1 execute shopbmc-db --local --file=migrations/0001_init.sql
npx wrangler d1 execute shopbmc-db --local --file=migrations/0002_seed.sql
npm run dev
```

### 3. Deploy to Cloudflare Workers (`shopbmc-db`)
```bash
npx wrangler d1 execute shopbmc-db --remote --file=migrations/0001_init.sql
npx wrangler d1 execute shopbmc-db --remote --file=migrations/0002_seed.sql
npx wrangler secret put ADMIN_SESSION_SECRET
npm run build
npm run deploy
```

> **Demo Features to Try:**
> - **Coupon code:** Enter `BMC10` at `/checkout` (10% off orders ≥ 500.000đ, max 500.000đ discount).
> - **Order tracking (`/orders`):** Look up seeded codes `BMC-202601`, `BMC-202602`, or place a new order to generate your own `BMC-XXXXXX` tracking code.
> - **Admin Portal (`/admin`):** On a fresh database, `/admin` prompts the site owner once to create the single Admin account, then locks setup permanently.

### 4. View the Refactored Vanilla Version (`legacy/`)
```bash
npm run dev:legacy
```
Open **http://localhost:4173/legacy/**.
