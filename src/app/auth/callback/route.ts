import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/lib/supabase/server";

function safeNext(val: string | null | undefined): string {
  if (!val || !val.startsWith("/") || val.startsWith("//")) return "/";
  return val;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const token = searchParams.get("token");
  const cookieStore = await cookies();
  const cookieNext = cookieStore.get("pdr_auth_next")?.value;
  const next = safeNext(searchParams.get("next") ?? cookieNext);

  if (token) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyRecoveryToken(token);
    if (!error) {
      const res = NextResponse.redirect(`${origin}${next}`);
      if (cookieNext) res.cookies.delete("pdr_auth_next");
      return res;
    }
    Sentry.captureException(error, { extra: { context: "auth-callback-recovery", next } });
    return NextResponse.redirect(`${origin}/auth/login?error=callback`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code, state);
    if (!error) {
      const res = NextResponse.redirect(`${origin}${next}`);
      if (cookieNext) res.cookies.delete("pdr_auth_next");
      return res;
    }
    Sentry.captureException(error, { extra: { context: "auth-callback-exchange", next } });
  } else {
    Sentry.captureMessage("auth-callback sin code", { extra: { next } });
  }

  return NextResponse.redirect(`${origin}/auth/login?error=callback`);
}
