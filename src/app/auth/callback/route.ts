import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";
import { OAUTH_STATE_COOKIE_NAME, SESSION_COOKIE_NAME } from "@/lib/db/session-jwt";

function safeNext(val: string | null | undefined): string {
  if (!val || !val.startsWith("/") || val.startsWith("//")) return "/";
  return val;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = await getSiteUrl();
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const token = searchParams.get("token");
  const cookieStore = await cookies();
  const cookieNext = cookieStore.get("pdr_auth_next")?.value;
  const next = safeNext(searchParams.get("next") ?? cookieNext);

  if (token) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyRecoveryToken(token);
    if (!error && data.session) {
      const res = NextResponse.redirect(`${origin}${next}`);
      res.cookies.set(SESSION_COOKIE_NAME, data.session.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      if (cookieNext) res.cookies.delete("pdr_auth_next");
      return res;
    }
    console.error("[auth/callback] recovery error:", error?.message);
    Sentry.captureException(error, { extra: { context: "auth-callback-recovery", next } });
    return NextResponse.redirect(`${origin}/auth/login?error=callback&reason=recovery`);
  }

  let reason = "no_code";
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, state);
    if (!error && data.session) {
      const res = NextResponse.redirect(`${origin}${next}`);
      res.cookies.set(SESSION_COOKIE_NAME, data.session.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      res.cookies.delete(OAUTH_STATE_COOKIE_NAME);
      if (cookieNext) res.cookies.delete("pdr_auth_next");
      return res;
    }
    reason = error?.code ?? "exchange_failed";
    console.error("[auth/callback] exchangeCodeForSession failed:", reason, error?.message);
    Sentry.captureException(error, { extra: { context: "auth-callback-exchange", next, reason } });
  } else {
    console.error("[auth/callback] sin code");
    Sentry.captureMessage("auth-callback sin code", { extra: { next } });
  }

  return NextResponse.redirect(`${origin}/auth/login?error=callback&reason=${encodeURIComponent(reason)}`);
}
