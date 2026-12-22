import { NextResponse, type NextRequest } from "next/server";
import { createAwsDbClient } from "@/lib/db/pg-client";

const STAFF_PREFIXES = ["/admin"];
const STAFF_LOGIN_PATH = "/admin-login";
const REPARTIDOR_PREFIX = "/repartidor";
const CUSTOMER_PREFIXES = ["/cuenta", "/checkout", "/pedido"];
const CHANGE_PASSWORD_PATH = "/auth/cambiar-password";

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request });

  const path = request.nextUrl.pathname;
  const isStaffRoute = STAFF_PREFIXES.some((p) => matchesPrefix(path, p));
  const isRepartidorRoute = matchesPrefix(path, REPARTIDOR_PREFIX);
  const isCustomerRoute = CUSTOMER_PREFIXES.some((p) => matchesPrefix(path, p));

  if (!isStaffRoute && !isRepartidorRoute && !isCustomerRoute) {
    return response;
  }

  const supabase = createAwsDbClient({
    cookies: {
      get: (name) => request.cookies.get(name),
    },
    serviceRole: false,
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginPath = isStaffRoute ? STAFF_LOGIN_PATH : "/auth/login";
    const redirectUrl = new URL(loginPath, request.url);
    redirectUrl.searchParams.set("next", path);
    return NextResponse.redirect(redirectUrl);
  }

  const { data: profile } = await supabase
    .from<{ role: string; must_change_password: boolean }>("profiles")
    .select("role, must_change_password")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  const staffRoles = ["admin", "gerente", "marketing", "operaciones"];
  if (isStaffRoute && !staffRoles.includes(profile.role)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (isRepartidorRoute && profile.role !== "repartidor") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (
    profile.must_change_password &&
    (isStaffRoute || isRepartidorRoute) &&
    path !== CHANGE_PASSWORD_PATH
  ) {
    return NextResponse.redirect(new URL(CHANGE_PASSWORD_PATH, request.url));
  }

  return response;
}
