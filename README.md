# ShopBMC — Badminton E-Commerce Store (Portfolio Edition)

A full-stack badminton equipment storefront rebuilt from a 2024 university HTML/CSS project into a production-structured **Next.js + TypeScript + Tailwind CSS + SQLite** application, while preserving a clean refactored Vanilla HTML/CSS/JS version in `legacy/`.

---

## Project Evolution (Before → After)

| Phase | Scope | Key Improvements |
|---|---|---|
| **Original (2024)** | Raw static HTML pages | Inline duplicated CSS, broken navigation across pages, unstyled placeholder item lists, accidental browser-saved HTML dumps (`2 MB+`), exposed personal contact info, mixed product names/brands. |
| **Phase 1 — Cleanup & Data** | Clean repository & catalog | Removed all junk files & personal PII, reset Git history for a clean public portfolio, fixed product typos/brand mismatches, normalized **60 real badminton products** into `data/products.json`. |
| **Phase 2 — `legacy/`** | Refactored Vanilla Stack | Shared CSS design tokens, unified responsive header/footer across 5 pages, dynamic catalog search & filters, quick-view modal, `localStorage` cart drawer. |
| **Phase 3 — Root App** | Full-Stack Next.js App | App Router + TypeScript + Tailwind CSS + built-in `node:sqlite`, REST APIs, Zod validation, transactional checkout & stock management, order tracking, HMAC-authenticated `/admin` CRUD dashboard, and Vitest test suite. |

---

## Tech Stack & Architecture

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Database:** Next.js Route Handlers + built-in `node:sqlite` (`DatabaseSync` with WAL mode, auto-seeded from `data/products.json`)
- **Validation & Security:**
  - Strict `zod` schemas for checkout, product CRUD, and admin authentication
  - Parameterized SQL queries across all database operations
  - Server-side authoritative order pricing & atomic stock decrement inside `BEGIN IMMEDIATE ... COMMIT` transactions
  - HMAC-SHA256 signed `HttpOnly` admin session cookies verified with `crypto.timingSafeEqual`
  - Public order lookup masks customer phone numbers (`090***6789`)
- **Testing:** Vitest (`tests/pricing.test.ts`, `tests/validation.test.ts`, `tests/auth.test.ts`, `tests/db-orders.test.ts`)

---

## Quick Start (Local)

### Prerequisites
- **Node.js 22.13+ / 26+** (required for built-in `node:sqlite`)
- **Python 3** (optional, only for serving the `legacy/` static site)

### 1. Run the Full-Stack Next.js App
```bash
# 1. Create local environment file from template
cp .env.example .env.local

# 2. Install dependencies & launch dev server
npm install
npm run dev
```
Open **http://localhost:3000**.

> **Demo Features to Try:**
> - **Coupon code:** Enter `BMC10` at `/checkout` (10% off orders ≥ 500.000đ, max 500.000đ discount).
> - **Order tracking (`/orders`):** Look up seeded codes `BMC-202601`, `BMC-202602`, or place a new order to generate your own `BMC-XXXXXX` tracking code.
> - **Admin Portal (`/admin`):** Sign in using `ADMIN_USERNAME` and `ADMIN_PASSWORD` configured in your `.env.local`.

### 2. Run the Refactored Vanilla Version (`legacy/`)
```bash
npm run dev:legacy
```
Open **http://localhost:4173/legacy/**.

### 3. Run Tests & Checks
```bash
npm test          # Vitest unit & in-memory SQLite tests
npm run typecheck # TypeScript strict check
npm run build     # Production Next.js build
```
