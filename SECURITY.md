# FS Student Space — Security Architecture & Operations

## 1. Roles & Authorization
- **Two global roles**: `student` and `admin` (plus `is_owner` flag for the platform owner).
- **Owner-only role assignment**: Only `is_owner = true` can grant or revoke `admin` privileges via `/api/admin/users` and enforced at the database level by `trg_prevent_profile_privilege_escalation`.
- **Server-side enforcement**: All admin and moderation APIs verify `auth.getUser()` and `profiles.role` server-side.

## 2. Distributed Rate Limiting
- Implemented in `src/lib/security/rate-limit.ts` + `src/lib/security/config.ts`.
- Backed by `public.rate_limits` and the atomic `public.check_rate_limit(p_key, p_limit, p_window_seconds)` PostgreSQL `SECURITY DEFINER` RPC—works across all Vercel serverless instances on Supabase Free.
- Returns `429 Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers.

## 3. Security Headers
Configured in `next.config.ts`:
- `Content-Security-Policy` (restricts scripts, styles, images, connections to `'self'` and `*.supabase.co`, `frame-ancestors 'none'`).
- `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

## 4. Environment Variables
- **Public (`NEXT_PUBLIC_`)**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Server-only Secrets**: `SUPABASE_SERVICE_ROLE_KEY` (never exposed to browser).

## 5. Manual Dashboard Configuration
- **Supabase Dashboard**:
  - Run migrations `0021`, `0022`, and `0023` in the SQL Editor.
  - Enable Email Verification & configure Auth Rate Limits under **Authentication → Rate Limits**.
  - Enable **MFA** for administrator accounts.
- **Vercel Dashboard**:
  - Enable **Vercel Attack Challenge Mode / Firewall** (Free tier) for edge DDoS protection.
  - Keep `SUPABASE_SERVICE_ROLE_KEY` scoped to Production/Preview server environments only.

## 6. Backups & Disaster Recovery (Supabase Free)
- Supabase Free does not include automated Point-in-Time Recovery (PITR).
- **Recommended procedure**: Run weekly `pg_dump` exports via GitHub Actions or local CLI to encrypted private storage, and test restoration on a staging project before relying on a backup.

## 7. Security Checklist for Future Features
1. Authentication (`supabase.auth.getUser()`) verified server-side.
2. Authorization & resource ownership verified.
3. Strict Zod input validation.
4. Distributed rate limiting (`enforceRateLimit`).
5. RLS policies & `GRANT`s verified.
6. Security events logged via `logSecurityEvent`.
