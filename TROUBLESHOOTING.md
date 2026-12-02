# INDIAbids Setup, Database & Deployment Troubleshooting Guide

This document records every issue encountered while preparing INDIAbids for production (Neon PostgreSQL + Express API + Next.js on Vercel), **why** it happened, and the **verified solution** that works.

---

## 1. `nmcli` DNS & Shell Paste Errors

### Error
```text
Error: unknown connection '<US5G>'.
ipv4.ignore-auto-dns: command not found
ipv6.ignore-auto-dns: command not found
```

### Cause
1. **Literal angle brackets (`<US5G>`)**: Angle brackets in examples are placeholders. The NetworkManager connection name is `US5G` (without `< >`).
2. **Broken multi-line paste**: Pressing Enter in bash/zsh without a trailing `\` splits the command, so `ipv4.ignore-auto-dns` / `ipv6.ignore-auto-dns` executes as a separate shell command.
3. **Mangled paste / duplicate command names**: e.g. `cat cat`, `npx npx prismapush`, or `npx tsc tsx`.

### Working Solution
Always paste single-line commands cleanly, then reactivate the connection:
```bash
nmcli connection modify "US5G" ipv4.dns "1.1.1.1 8.8.8.8" ipv4.ignore-auto-dns yes
nmcli connection modify "US5G" ipv6.method disabled ipv6.dns "" ipv6.ignore-auto-dns no
nmcli connection up "US5G"
```
Verify applied DNS:
```bash
nmcli device show wlan0 | grep DNS
```

> **Note on Kali `nc`**: Kali ships `netcat-traditional`, which does not support `-4` (`nc: invalid option -- '4'`). Use `getent ahostsv4 <host>` to check IPv4 DNS resolution instead.

---

## 2. `prisma db push` Fails with `P1001`, While `server/src/seed.ts` Connects

### Error
```text
Error: P1001: Can't reach database server at `ep-...-pooler.c-6.us-east-2.aws.neon.tech:5432`
```
Even though Neon Console shows the database as active, Neon SQL Editor works (HTTPS port `443`), and `npx tsx server/src/seed.ts` connects to Postgres (`5432`).

### Cause
1. **OS DNS / IPv6 vs Node IPv4 fallback**:
   - `server/src/lib/prisma.ts` uses a custom `resilientLookup` + `createResilientPgSocket` that falls back to `1.1.1.1` / `8.8.8.8` and **forces IPv4 (`resolve4`)**.
   - `prisma db push` (Prisma's schema engine binary) uses the OS resolver (`getaddrinfo`). When `getent hosts` returns IPv6 (`2600:1f16:...`) addresses or the router/ISP DNS drops Neon queries, Prisma CLI fails with `P1001`.
2. **Neon `-pooler` endpoint**:
   - Prisma CLI (`db push` / `migrate`) should target Neon's **direct** endpoint (hostname without `-pooler`) with `connect_timeout=15`, not the `-pooler` endpoint.

### Working Solution
**Recommended (works even when ISP/router DNS or IPv6 blocks `prisma` CLI):**
Run the idempotent schema sync script that uses `server/src/lib/prisma.ts` (inheriting the IPv4 + `1.1.1.1`/`8.8.8.8` fallback):
```bash
npm run db:sync
```
*(Or directly: `npx tsx server/src/sync-schema.ts`)*

**Alternative (for `prisma db push` CLI directly):**
Use Neon's **direct** (non-pooler) URL with `sslmode=verify-full&connect_timeout=15`:
```bash
DATABASE_URL="postgresql://<user>:<password>@<your-neon-endpoint>.us-east-2.aws.neon.tech/neondb?sslmode=verify-full&connect_timeout=15" npx prisma db push --config prisma7.config.ts
```

---

## 3. `P2022`: Column `scope` of Relation `Board` Does Not Exist

### Error
```text
PrismaClientKnownRequestError:
Invalid `prisma.board.create()` invocation:
The column `scope of relation Board` does not exist in the current database.
code: 'P2022'
```

### Cause
1. `prisma/migrations/` is behind `prisma/schema.prisma`:
   - Schema changes such as `BoardScope` / `Board.scope`, `User.name`, `Business.manageTokenHash`, `Business.contactEmail`, `Business.contactPhone`, nullable `Business.ownerId` / `Payment.initiatedById`, and cascade/set-null rules were pushed directly in dev (`db push`) instead of recorded in `prisma/migrations/`.
   - Running `prisma migrate deploy` on a fresh database therefore creates tables *without* `Board.scope` and those newer fields.
2. Also avoid running `npx tsc tsx server/src/seed.ts` — the seed command is `npx tsx server/src/seed.ts`.

### Working Solution
Sync the schema first, then seed:
```bash
npm run db:sync
npx tsx server/src/seed.ts
```
*(Wait for both commands to complete; `seed.ts` clears existing data with `TRUNCATE ... CASCADE` and seeds 23 categories and 851 boards: 23 National + 828 State/UT boards.)*

---

## 4. `pg` / `pg-connection-string` SSL Mode Security Warning

### Warning
```text
Warning: SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'.
```

### Cause
`pg-connection-string` warns when `DATABASE_URL` uses `sslmode=require` (default on many Neon snippets).

### Working Solution
Change `sslmode=require` to `sslmode=verify-full` in your `.env` `DATABASE_URL` (and remove `channel_binding=require` if a client library does not support it).

---

## 5. Next.js & Vercel Frontend Deployment Issues

### Issue A: Multiple Lockfiles Warning in `web/`
```text
⚠ Warning: Next.js inferred your workspace root, but it may not be correct.
We detected multiple lockfiles and selected the directory of .../INDIAbids/package-lock.json as the root directory.
```
- **Fix**: `web/next.config.ts` now sets `turbopack.root` explicitly to the `web/` directory.

### Issue B: Empty / Trailing-Slash `NEXT_PUBLIC_API_URL`
- **Fix**: `web/api/client.ts` exports a normalized `API_BASE` (trims whitespace, falls back when empty, strips trailing slashes) and `web/components/ui/google-auth-button.tsx` reuses it.

### Issue C: Auth Cookies Across Domains on Vercel
- `server/src/modules/auth/auth-cookie.ts` uses an `HttpOnly` refresh cookie (`__Host-INDIAbids_refresh` when HTTPS is enabled).
- **Production best practice**: Attach custom subdomains under the same registrable domain (e.g. `https://indiabids.in` on Vercel + `https://api.indiabids.in` for the Express backend) so the cookie is first-party/same-site and never blocked by Safari ITP or strict browser third-party cookie settings.
- In Vercel Project Settings (**Root Directory: `web`**), set:
  - `NEXT_PUBLIC_API_URL=https://api.indiabids.in/api/v1`
  - `NEXT_PUBLIC_RAZORPAY_KEY_ID=<your-razorpay-key-id>`
  - `NEXT_PUBLIC_PORTFOLIO_URL=https://tejasportfoilo.vercel.app/` (optional)
- On the backend host, set:
  - `CORS_ORIGIN=https://indiabids.in,https://<your-vercel-domain>.vercel.app`
  - `FRONTEND_URL=https://indiabids.in`
  - `TRUST_PROXY=1`
