import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export function getClientIp(request: Request): string {
  // Prefer Vercel / trusted proxy headers over raw X-Forwarded-For
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",")[0].trim();

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();

  return "unknown";
}

export async function enforceRateLimit(
  supabase: SupabaseClient,
  options: {
    key: string;
    limit: number;
    windowSeconds: number;
  }
): Promise<NextResponse | null> {
  try {
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: options.key,
      p_limit: options.limit,
      p_window_seconds: options.windowSeconds,
    });

    if (error || !data || !Array.isArray(data) || data.length === 0) {
      // Fail open if RPC not yet migrated so app remains available
      return null;
    }

    const row = data[0] as { allowed: boolean; remaining: number; retry_after: number };
    if (!row.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(row.retry_after || 60),
            "X-RateLimit-Limit": String(options.limit),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    return null;
  } catch {
    return null;
  }
}
