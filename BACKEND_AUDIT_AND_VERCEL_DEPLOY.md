# INDIAbids Backend Audit, Fixes & Vercel Deployment Guide

**Review Date:** 2026-12-04  
**Scope:** Express API (`server/src`), Prisma Schema & Seeds (`prisma/`, `server/src/seed.ts`), Payment/Webhook Reconciliation, Auth/OAuth/Cookies, Redis Leaderboard Cache, Vercel Serverless Packaging (`vercel.json`, `api/index.mjs`), and Live Database Hygiene.

---

## 1. End-to-End Flow & Security Audit Findings (Fixed)

### 1.1 National Board Minimum Bid Mismatch (`₹500` vs `₹200`) — **HIGH Functional Blocker**
- **Root Cause:** While the frontend (`web/`) sets National Boards to a **₹200** minimum entry bid (`20000` paise), the backend still hardcoded `50000n` (`₹500`) across board creation, seed scripts, and the live PostgreSQL `Board` table (`"natMinBidPaise": "50000"`). Any ₹200 National bid from the frontend would have failed with `400 BID_AMOUNT_TOO_LOW`.
- **Fix Applied:**
  - Created shared constants & canonical state validation in [`server/src/modules/boards/india-states.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/boards/india-states.ts) defining `NATIONAL_MIN_BID_PAISE = 20_000n` (`₹200`) and `STATE_MIN_BID_PAISE = 10_000n` (`₹100`).
  - Updated [`server/src/modules/bidding/bidding.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/bidding/bidding.service.ts), [`server/src/modules/boards/board.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/boards/board.service.ts), and [`server/src/seed.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/seed.ts) to use `NATIONAL_MIN_BID_PAISE` (`20000n`).
  - Ran `npm run db:seed` against Postgres, updating all 23 National Boards to `20000` paise (`₹200`).

### 1.2 Arbitrary Fake State Board Creation (`board.service.ts`, `bidding.service.ts`) — **MEDIUM Integrity Vulnerability**
- **Root Cause:** Both `getBoardByKey` and `placeBid` auto-upserted new `Board` records for any arbitrary state string or key suffix (e.g., `/api/v1/boards/media-news-fakestate` or `scope: "STATE", state: "Anything"`), allowing attackers to pollute PostgreSQL with unlimited fake boards.
- **Fix Applied:** Added `resolveCanonicalState()` in [`india-states.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/boards/india-states.ts) validating strictly against the 36 official Indian States and Union Territories. Invalid states now fail cleanly with `404 BOARD_NOT_FOUND` (lookup) or `400 INVALID_STATE` (bidding/creation). Also updated `createfBoard` in [`board.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/boards/board.service.ts) to set `scope` (`NATIONAL` / `STATE`) and matching `minBidPaise`.

### 1.3 Missing Category Check & Idempotency Replay Gaps in `placeBid` — **HIGH Business-Logic Vulnerability**
- **Root Cause:**
  1. When raising a bid via `businessId` or `manageToken`, `placeBid` did not verify `business.categoryId === board.categoryId`, allowing a business from Category A to enter Category B's leaderboard.
  2. Supplying both `manageToken` and a mismatched `businessId` silently prioritized `manageToken`.
  3. Idempotency replay (`idempotencyKey`) returned the old `orderId` even after `status === "SUCCEEDED"` or after `expiresAt` elapsed, and did not verify `initiatedById === userId`.
- **Fix Applied in [`bidding.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/bidding/bidding.service.ts):**
  - Enforced `409 CATEGORY_MISMATCH` whenever `business.categoryId !== board.categoryId`.
  - Enforced `400 BUSINESS_TOKEN_MISMATCH` if both `manageToken` and `businessId` are supplied for different businesses.
  - Rejected idempotency replays for `SUCCEEDED` (`409 PAYMENT_ALREADY_SUCCEEDED`), expired (`409 PAYMENT_ORDER_EXPIRED`), refunded/failed (`409 PAYMENT_ALREADY_FAILED`), or mismatched `initiatedById` / `ownerId` (`409 IDEMPOTENCY_CONFLICT`).

### 1.4 Destructive Seed / Test Scripts & Legacy Dummy Data — **CRITICAL Production Data Risk & Hygiene**
- **Root Cause:**
  1. `server/src/seed.ts` executed `TRUNCATE TABLE "PaymentWebhookEvent", "Bid", "Payment", "BoardMembership", "Business", "AuthSession", "User" CASCADE` unconditionally on run—which would wipe all real authenticated users and payments in production.
  2. `prisma/seed.ts` still contained 6 legacy dummy categories (`restaurants`, `finance`, `saas`, `education`, `healthcare`, `real-estate`) instead of the 23 curated INDIAbids categories.
  3. `server/src/test.e2e.ts` and `server/src/test.concurrency.ts` also ran `TRUNCATE ... User CASCADE` + `redis.flushdb()` in `finally` blocks with no `NODE_ENV=production` guard.
- **Fix Applied:**
  - Refactored [`server/src/seed.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/seed.ts) to export a non-destructive `seedCategoriesAndBoards()` using `upsert`, touching only `Category` and `Board` rows (`23` categories + `851` boards) and preserving real users/businesses/payments. Any destructive `--reset` now requires both `NODE_ENV !== "production"` and `CONFIRM_RESET=YES`.
  - Updated [`prisma/seed.ts`](file:///home/ritwikrai/Desktop/INDIAbids/prisma/seed.ts) to invoke `seedCategoriesAndBoards()` directly (removing the 6 dummy categories).
  - Updated [`server/src/test.e2e.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/test.e2e.ts) and [`server/src/test.concurrency.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/test.concurrency.ts) to block execution in `NODE_ENV=production` unless `ALLOW_E2E_IN_PROD=true` and to delete only their own synthetic test records/Redis members instead of truncating tables or flushing Redis.
  - Confirmed live PostgreSQL & Redis contain **0 fake accounts or dummy listings** (`users: 0`, `businesses: 0`, `bids: 0`, `payments: 0`, `categories: 23`, `boards: 851`, `redisKeys: []`).

### 1.5 Vercel Proxy, Env Validation, Redis Fallback & Serverless Runtime Hazards — **HIGH Reliability Fix**
- **Root Causes:**
  1. `env.TRUST_PROXY` defaulted to `0`; behind Vercel's reverse proxy (`X-Forwarded-For`), `express-rate-limit` throws `ValidationError` unless `trust proxy` is enabled.
  2. Optional URL/enum env vars (`GOOGLE_REDIRECT_URI`, `FRONTEND_URL`, `SENTRY_DSN`, `COOKIE_SAME_SITE`, `COOKIE_SECURE`, `REDIS_SOCKET_PATH`) in [`server/src/config/env.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/config/env.ts) used `.optional()` without stripping `""`, crashing boot if blank env vars were saved in Vercel UI.
  3. `express.json({ verify })` checked `req.url?.startsWith(...)` instead of normalized `originalUrl`, risking missing `req.rawBody` for Razorpay webhooks behind rewrites.
  4. Root `GET /` returned `404 ROUTE_NOT_FOUND` (added clean `200 OK` JSON status in [`health.routes.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/routes/health.routes.ts)).
  5. `PrismaPg` pool (`max: 10`) and `ioredis` lacked serverless pool/timeout bounds (`max: 3` on Vercel, `globalThis` singletons, bounded `connectTimeout`/`commandTimeout`, and 60s empty-board sentinel keys so polling empty leaderboards does not hammer Postgres every 4s).
- **Fixes Applied:**
  - [`server/src/app.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/app.ts): auto-enables `trust proxy` on Vercel (`process.env.VERCEL`), shares `getAllowedOrigins()` with [`require-same-origin.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/middleware/require-same-origin.ts), normalizes `rawBody` capture path.
  - [`server/src/lib/prisma.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/lib/prisma.ts): `max: process.env.VERCEL ? 3 : 10`, `idleTimeoutMillis: 10_000` on Vercel, `globalThis` singleton reuse.
  - [`server/src/lib/redis.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/lib/redis.ts): `globalThis` singleton reuse, `connectTimeout: 4000`, `commandTimeout: 3500`, `maxRetriesPerRequest: 1` on Vercel, empty-board sentinel key `leaderboard:v2:<boardId>:empty` (`EX 60`), and `removeBusinessFromRedisLeaderboard()`.

### 1.6 Auth, Business Update & Payment Validation Hardening
- [`server/src/modules/auth/tokens.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/auth/tokens.ts): fixed JWT protected header field to standard `typ: "JWT"`.
- [`server/src/modules/auth/auth-cookie.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/auth/auth-cookie.ts) & [`server/src/modules/auth/auth.controller.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/auth/auth.controller.ts): aligned OAuth state cookie `secure` flag with `isSecureCookie`, cleared stale refresh cookies on invalid/expired/reused refresh attempts, and added `Cache-Control: no-store` on `/auth/logout`.
- [`server/src/modules/businesses/business.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/businesses/business.service.ts): blocked `updateBusiness` on non-`ACTIVE` (`SUSPENDED`/`REJECTED`) listings.
- [`server/src/modules/payments/payment.controller.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/payments/payment.controller.ts), [`payment.service.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/payments/payment.service.ts), [`payment.webhook.controller.ts`](file:///home/ritwikrai/Desktop/INDIAbids/server/src/modules/payments/payment.webhook.controller.ts): enforced UUID validation via `paymentIdSchema` on `GET /payments/status/:id`, removed dead failed-order branch in `verifyPayment` in favor of explicit refund guards, and rejected `payment.captured` webhook payloads where `captured === false`.

---

## 2. Verification Results Run in This Session

All checks below ran after all backend and frontend edits were finalized:

1. **Prisma Generate + TypeScript Compile + Vercel ESM Bundle:**
   - Command: `npm run prisma:generate && npm run build && npm run build:vercel`
   - Result: Exited `0` — generated Prisma Client (`7.10.0`), compiled `dist/`, bundled `dist/vercel.mjs` (`178.5kb`).
2. **Schema Sync & Idempotent Board Seed:**
   - Command: `npm run db:sync && npm run db:seed`
   - Result: Exited `0` — synced `23` categories and `851` boards (`20000` paise National / `10000` paise State).
3. **Backend E2E & Concurrency/Security Suites:**
   - Command: `npm run test:e2e && npm run test:concurrency` (`NODE_ENV=test`)
   - Result: Both exited `0` — verified board fetch (`MinBid: 20000`), anonymous bid + one-time `manageToken`, Razorpay webhook reconciliation (`SUCCEEDED`), Redis leaderboard ranking, `/manage/:token` lookup, user registration + listing claim, invalidation of old `manageToken` (`404`), `/businesses/mine`, IDOR protection (`401`/`403`), webhook amount mismatch rejection (`400`), concurrent verify + webhook idempotency (`60000n` single increment), and public PII omission.
4. **Compiled Vercel Entrypoint Smoke Test (`VERCEL=1` under pure Node ESM):**
   - Executed `api/index.mjs` directly via `node` with `X-Forwarded-For` header:
     - `GET /` -> `200`
     - `GET /api/v1/health` -> `200`
     - `GET /api/v1/ready` -> `200` (`database: "connected"`, `redis: "connected"`)
     - `GET /api/v1/categories` -> `200` (`23` categories)
     - `GET /api/v1/boards/media-news-national` -> `200` (`minBidPaise: "20000"`)
     - `GET /api/v1/boards/media-news-fakestate` -> `404`
     - `GET /api/v1/payments/status/not-a-uuid` -> `400`
     - `GET /api/v1/auth/providers` -> `200` (`manual: true`, `google: true`)
5. **Database & Redis Hygiene Check:**
   - Verified post-test database state: `users: 0`, `businesses: 0`, `bids: 0`, `payments: 0`, `categories: 23`, `boards: 851`, `redisKeys: []`.
6. **Frontend Verification (`web/`):**
   - Command: `npx tsc --noEmit && npm run lint && npm run build`
   - Result: Exited `0` — zero TypeScript/ESLint errors across all 18 Next.js routes.

> **Important Note Observed During Testing:** During `test:e2e`, Razorpay's order API returned `401 Authentication failed` with the current local `.env` Razorpay keys (expected in test mode when live/active Razorpay keys aren't supplied). In Vercel production, ensure active `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are set before accepting real payments.

---

## 3. Steps to Deploy the Backend on Vercel

Vercel packaging is now configured at the repository root:
- [`vercel.json`](file:///home/ritwikrai/Desktop/INDIAbids/vercel.json)
- [`api/index.mjs`](file:///home/ritwikrai/Desktop/INDIAbids/api/index.mjs) (exports the `esbuild` bundle generated at `dist/vercel.mjs`)
- [`public/.gitkeep`](file:///home/ritwikrai/Desktop/INDIAbids/public/.gitkeep)
- [`package.json`](file:///home/ritwikrai/Desktop/INDIAbids/package.json) (`build:vercel` & `prisma:generate`)

### Step 1: Commit and Push Backend Changes to GitHub
Review `git status` / `git diff` at the repo root (`/home/ritwikrai/Desktop/INDIAbids`), then commit and push `main` to GitHub.

### Step 2: Create a Separate Vercel Project for the Backend API
1. Go to **Vercel Dashboard → Add New → Project** and import `Ritwikcp-ctrl/INDIAbids`.
2. Set **Root Directory** to `.` *(repository root, NOT `web/`)*.
3. Framework Preset: **Other** (Vercel reads `vercel.json` automatically: `npm run prisma:generate && npm run build && npm run build:vercel`).
4. Add **Environment Variables** in Vercel Project Settings:

| Variable | Recommended Production Value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Required |
| `DATABASE_URL` | Neon PostgreSQL pooled URL (`?sslmode=verify-full`) | Required |
| `REDIS_URL` | Upstash / Redis TLS URL (`rediss://...`) | Required (falls back to Postgres on failure) |
| `CORS_ORIGIN` | `https://your-frontend.vercel.app,https://indiabids.in` | Comma-separated frontend origins, no trailing slash |
| `FRONTEND_URL` | `https://your-frontend.vercel.app` (or `https://indiabids.in`) | Used for Google OAuth redirects |
| `TRUST_PROXY` | `1` | Already auto-enabled on `VERCEL`, good to keep `1` |
| `ACCESS_TOKEN_SECRET` | `openssl rand -base64 48` | Must decode to >= 32 bytes (min 43 base64 chars) |
| `ACCESS_TOKEN_ISSUER` | `bidindia-api` | Or `indiabids-api` |
| `ACCESS_TOKEN_AUDIENCE` | `bidindia-web` | Or `indiabids-web` |
| `ACCESS_TOKEN_TTL_MINUTES` | `15` | `5`–`60` |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | `1`–`90` |
| `RAZORPAY_KEY_ID` | Live or Test Razorpay Key ID | Matches `NEXT_PUBLIC_RAZORPAY_KEY_ID` on frontend |
| `RAZORPAY_KEY_SECRET` | Matching Razorpay Key Secret | Required for `orders.create` & checkout verification |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay Webhook Secret | Required for `/api/v1/payments/webhooks/razorpay` |
| `PAYMENT_ORDER_TTL_MINUTES` | `30` | `5`–`60` |
| `GOOGLE_CLIENT_ID` | *(from Google Cloud Console)* | Optional; enables Google Sign-In |
| `GOOGLE_CLIENT_SECRET` | *(from Google Cloud Console)* | Optional; enables Google Sign-In |
| `GOOGLE_REDIRECT_URI` | `https://<backend-domain>/api/v1/auth/google/callback` | Must also be added in Google OAuth Authorized Redirect URIs |
| `COOKIE_SAME_SITE` | `none` *(if frontend & backend are on different domains)* | Use `lax` if sharing the same root domain (e.g., `indiabids.in` + `api.indiabids.in`) |
| `COOKIE_SECURE` | `true` | Required over HTTPS / `SameSite=none` |

> **Important Cookie & OAuth Domain Tip:**  
> If your frontend is on `https://indiabids.vercel.app` and your backend is on `https://indiabids-api.vercel.app`, Safari ITP and strict privacy browsers may block cross-site third-party cookies (`SameSite=None`). For 100% reliable refresh sessions across every browser, attach custom subdomains under one root domain—for example `https://indiabids.in` (`web/`) and `https://api.indiabids.in` (backend)—or proxy `/api/v1/*` through Next.js rewrites on the frontend.

5. Deploy!

### Step 3: Verify Backend Endpoints After Deploy
```bash
curl https://<your-backend-domain>/
curl https://<your-backend-domain>/api/v1/health
curl https://<your-backend-domain>/api/v1/ready
curl https://<your-backend-domain>/api/v1/categories
curl https://<your-backend-domain>/api/v1/boards/media-news-national
```
Verify `/api/v1/ready` returns `database: "connected"` and `redis: "connected"`, and `minBidPaise` is `"20000"`.

### Step 4: Connect Frontend (`web/`) & Webhooks
1. In your **Frontend Vercel project** (`web/`):
   - Set `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api/v1`
   - Set `NEXT_PUBLIC_RAZORPAY_KEY_ID=<your-razorpay-key-id>`
   - Trigger a frontend redeploy so `NEXT_PUBLIC_*` client env vars bake into the bundle.
2. In **Razorpay Dashboard → Account & Settings → Webhooks**:
   - Webhook URL: `https://<your-backend-domain>/api/v1/payments/webhooks/razorpay`
   - Secret: identical to `RAZORPAY_WEBHOOK_SECRET`
   - Active Events: `payment.captured`, `payment.failed`
3. In **Google Cloud Console → Credentials → OAuth 2.0 Client** (if using Google Sign-In):
   - Authorized Redirect URI: `https://<your-backend-domain>/api/v1/auth/google/callback`
4. Finally, open `/register` on the live site and register your first real authenticated user!
